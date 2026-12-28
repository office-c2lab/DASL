import Tooltip from '../components/tooltip/Tooltip';
import PanelCloseButton from '../components/panels/PanelCloseButton';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { useMissionToolsStore } from '../stores/useMissionToolsStore';
import { panelTitleClass } from './panelStyles';
import {
  ChartNoAxesColumn,
  ClipboardCheck,
  FilePenLine,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { MissionToolsContext } from '../components/assistant/missionToolsContext';
import useMissionProfilingAccess from '../hooks/useMissionProfilingAccess';
import useStudentMissionDefinition from '../hooks/useStudentMissionDefinition';
import MissionAiAssistantPanel from './MissionAiAssistantPanel';
import './StudentMissionToolsWorkspace.css';

const stageTools = {
  profiling: { label: '품질 검토', icon: ClipboardCheck },
  preprocessing: { label: '전처리 설정', icon: SlidersHorizontal },
  analysis: { label: '분석 설정', icon: SlidersHorizontal },
  visualization: { label: '시각화 설정', icon: ChartNoAxesColumn },
};
const reportTool = { label: '최종 분석 보고서', icon: FilePenLine };
// The submission stage only previews the finished work, so it has no stage tool.
const toolStages = [...Object.keys(stageTools), 'submission'];

function ToolsWorkspace({ missionId, stage, children }) {
  const { key: navigationKey, state: navigationState } = useLocation();
  const selected = stageTools[stage];
  const hasReport = stage === 'visualization';
  const initialTool =
    hasReport && navigationState?.tool === 'report' ? 'report' : selected ? 'stage' : null;
  const pageKey = JSON.stringify([missionId, stage, navigationKey]);
  const storedPageKey = useMissionToolsStore(state => state.pageKey);
  const storedActive = useMissionToolsStore(state => state.active);
  const enterPage = useMissionToolsStore(state => state.enterPage);
  const leavePage = useMissionToolsStore(state => state.leavePage);
  const updateActive = useMissionToolsStore(state => state.setActive);
  const active = storedPageKey === pageKey ? storedActive : initialTool;
  const setActive = useCallback(value => updateActive(pageKey, value), [pageKey, updateActive]);
  useEffect(() => {
    enterPage(pageKey, initialTool);
    return () => leavePage(pageKey);
  }, [pageKey, initialTool, enterPage, leavePage]);
  const [slot, setSlot] = useState(null);
  const [reportSlot, setReportSlot] = useState(null);
  const [triggers, setTriggers] = useState({});
  const trigger = triggers.stage;
  const [assistantContext, setAssistantContext] = useState(null);
  const panelRef = useRef(null);
  const id = useId();
  const access = useMissionProfilingAccess(missionId);
  const mission = useStudentMissionDefinition(missionId);
  const dataset = access.dataset;
  const version = dataset?.versions.find(item => item.id === dataset.currentVersionId);
  const context = assistantContext ?? {
    studentId: access.studentId,
    missionId,
    missionTitle: mission?.title,
    stage,
    datasets:
      dataset && version
        ? [
            {
              id: dataset.id,
              name: dataset.name,
              versionId: version.id,
              fingerprint: version.fileAssetId,
              columns: version.columns,
              rowCount: version.rowCount,
              columnCount: version.columns.length,
            },
          ]
        : [],
  };
  const register = useCallback((tool, value) => {
    setTriggers(current => ({ ...current, [tool]: value }));
    return () => setTriggers(current => ({ ...current, [tool]: null }));
  }, []);
  const tools = useMemo(
    () => ({ slot, reportSlot, active, setActive, register, setAssistantContext }),
    [slot, reportSlot, active, setActive, register]
  );
  useEffect(() => {
    const current = useMissionToolsStore.getState();
    if (
      current.pageKey === pageKey &&
      current.active === 'stage' &&
      trigger &&
      !trigger.disabled &&
      !trigger.expanded
    )
      trigger.onClick();
  }, [pageKey, active, trigger]);
  const toolItems = [
    ...(selected ? [{ key: 'stage', ...selected }] : []),
    ...(hasReport ? [{ key: 'report', ...reportTool }] : []),
  ].map(item => {
    const itemTrigger = triggers[item.key];
    return {
      ...item,
      disabled: !itemTrigger || itemTrigger.disabled,
      reason:
        itemTrigger?.disabledReason ??
        (!itemTrigger ? '현재 화면에서 사용할 수 있는 작업이 없습니다.' : undefined),
    };
  });
  toolItems.push({ key: 'ai', label: 'AI 학습 도우미', icon: Sparkles });
  const activeLabel = toolItems.find(item => item.key === active)?.label;
  useEffect(() => {
    const panel = panelRef.current;
    if (!active) return;
    const previous = document.activeElement;
    const media = window.matchMedia('(min-width: 1280px)');
    function display() {
      if (panel.open) panel.close();
      if (media.matches) panel.show();
      else panel.showModal();
      panel.setAttribute('aria-modal', String(!media.matches));
    }
    display();
    media.addEventListener('change', display);
    return () => {
      media.removeEventListener('change', display);
      panel.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [active]);
  function selectTool(key) {
    if (active === key) setActive(null);
    else {
      if (key === 'stage' && !trigger?.expanded) trigger?.onClick();
      setActive(key);
    }
  }
  return (
    <MissionToolsContext.Provider value={tools}>
      {children}
      <div className="mission-tools" data-open={Boolean(active)}>
        <nav
          aria-label="도구"
          className="mission-tools-rail fixed top-0 right-0 z-30 flex flex-col items-center gap-3 border-l border-border bg-surface py-4"
        >
          {toolItems.map(({ key, label, icon: ToolIcon, disabled, reason }) => (
            <Tooltip
              as="button"
              key={key}
              id={`${id}-${key}-trigger`}
              type="button"
              aria-label={label}
              content={reason || label}
              placement="left"
              aria-expanded={active === key}
              aria-controls={id}
              disabled={disabled}
              onClick={() => selectTool(key)}
              className={`flex size-11 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled ${active === key ? 'bg-soft-blue text-primary' : 'text-muted hover:bg-background hover:text-primary'}`}
            >
              <ToolIcon size={24} aria-hidden="true" />
            </Tooltip>
          ))}
        </nav>
        <dialog
          id={id}
          ref={panelRef}
          aria-label={activeLabel ? `도구 · ${activeLabel}` : '도구'}
          onCancel={event => {
            event.preventDefault();
            setActive(null);
          }}
          onKeyDown={event => {
            if (
              event.key === 'Escape' &&
              !event.defaultPrevented &&
              !document.querySelector('dialog:modal')
            ) {
              event.preventDefault();
              setActive(null);
            }
          }}
          className="mission-tools-panel fixed top-0 z-40 left-auto m-0 flex-col overflow-hidden border-0 border-l border-border bg-surface p-0 text-text outline-none open:flex backdrop:bg-navy/30"
        >
          <nav
            aria-label="패널 도구 선택"
            className="flex shrink-0 gap-2 border-b border-border p-3 xl:hidden"
          >
            {toolItems.map(({ key, label, disabled }) => (
              <button
                key={key}
                type="button"
                disabled={disabled}
                aria-pressed={active === key}
                onClick={() => selectTool(key)}
                className={`min-h-9 flex-1 rounded-lg px-2 text-xs ${active === key ? 'bg-soft-blue text-primary' : 'text-muted hover:bg-background'} disabled:text-disabled`}
              >
                {label}
              </button>
            ))}
          </nav>
          <div
            ref={setSlot}
            hidden={active !== 'stage'}
            className="mission-tools-content min-h-0 flex-1 flex-col"
          >
            {selected && (!trigger || (trigger.disabled && !trigger.expanded)) && (
              <section aria-label={selected.label} className="flex min-h-0 flex-1 flex-col">
                <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <h2 className={panelTitleClass}>{selected.label}</h2>
                  <PanelCloseButton />
                </header>
                <p role="status" className="p-4 text-sm leading-6 text-muted">
                  {trigger?.disabledReason ||
                    '데이터를 선택하고 이전 단계를 완료하면 이 도구를 사용할 수 있습니다.'}
                </p>
              </section>
            )}
          </div>
          {hasReport && (
            <div
              ref={setReportSlot}
              hidden={active !== 'report'}
              className="mission-tools-content min-h-0 flex-1 flex-col"
            />
          )}
          {active === 'ai' && (
            <MissionAiAssistantPanel
              embedded
              id={`${id}-ai`}
              triggerId={`${id}-ai-trigger`}
              context={context}
              onClose={() => setActive(null)}
            />
          )}
        </dialog>
      </div>
    </MissionToolsContext.Provider>
  );
}

export default function StudentMissionToolsWorkspace({ children }) {
  const match = useMatch('/student/missions/:missionId/:stage');
  if (!toolStages.includes(match?.params.stage)) return children;
  return (
    <ToolsWorkspace key={`${match.params.missionId}:${match.params.stage}`} {...match.params}>
      {children}
    </ToolsWorkspace>
  );
}
