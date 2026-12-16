import PanelCloseButton from '../../../../components/panels/PanelCloseButton';
import { panelTitleClass } from '../../../../layout/panelStyles';
import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import { getMissionAssistantDatasetsFromRuns } from '../../../../services/missionAiAssistantMock';
import MissionToolContent from '../../../../layout/MissionToolContent';
import { useContext, useState } from 'react';
import { MissionToolsContext } from '../../../../components/assistant/missionToolsContext';
import { Plus, Eye, Save, Undo2, Redo2 } from 'lucide-react';
import { toast } from 'sonner';
import SearchField from '../../../../components/filters/SearchField';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { filterAnalysisResults } from '../analysis/missionAnalysisResultsList';
import { analysisTypeIcons } from '../analysis/missionAnalysisIcons';
import { getAnalysisResultTable } from '../analysis/missionAnalysisResultData';
import { dashboardUsesDataset, getDashboardError, getDashboardRunTitle } from './missionDashboard';
import {
  createFixedResultWidget,
  normalizeFixedDashboard,
  moveFixedDashboardWidget,
} from './fixedDashboard';
import FixedDashboardCanvas from './FixedDashboardCanvas';
import FixedDashboardSettingsDialog from './FixedDashboardSettingsDialog';
import MissionDashboardPreview from './MissionDashboardPreview';

export default function MissionDashboardEditor({ mission, run, history, studentId, readOnly }) {
  const tools = useContext(MissionToolsContext);
  const key = JSON.stringify([studentId, mission.id]);
  const store = useStudentDashboardStore();
  const datasetId = run.sourceSnapshot?.datasetId;
  const saved = dashboardUsesDataset(store.saved[key], datasetId) ? store.saved[key] : null;
  const draft = store.drafts[key];
  const runs = [...history, ...(saved?.runs ?? []), run].filter(
    (item, index, all) =>
      item.status === 'success' &&
      item.result &&
      all.findIndex(other => other.id === item.id) === index
  );
  const ownRunIds = new Set(runs.map(result => result.id));
  const ownDraft =
    draft &&
    (draft.datasetId === datasetId ||
      (!draft.datasetId &&
        draft.widgets.every(widget => !widget.runId || ownRunIds.has(widget.runId))));
  const [edits, setEdits] = useState(() => ({
    past: [],
    present: normalizeFixedDashboard(
      (ownDraft ? draft : null) ?? saved?.dashboard,
      mission,
      run,
      runs
    ),
    future: [],
  }));
  const dashboard = edits.present;
  const [resultSearch, setResultSearch] = useState('');
  const [preview, setPreview] = useState(false);
  const [settingsId, setSettingsId] = useState(null);
  const settingsWidget = dashboard.widgets.find(widget => widget.id === settingsId);
  const results = filterAnalysisResults(runs, resultSearch);
  const error = getDashboardError(dashboard, runs);
  const dirty =
    !saved ||
    JSON.stringify(saved.dashboard) !== JSON.stringify(dashboard) ||
    saved.completedRunId !== run.id;
  function commit(next) {
    if (readOnly) return;
    const normalized = normalizeFixedDashboard(next, mission, run, runs);
    if (JSON.stringify(normalized) === JSON.stringify(dashboard)) return;
    setEdits({ past: [...edits.past, dashboard].slice(-40), present: normalized, future: [] });
    store.updateDraft(key, normalized);
  }
  function addResult(result) {
    if (readOnly) return;
    commit({ ...dashboard, widgets: [...dashboard.widgets, createFixedResultWidget(result)] });
  }
  function removeResult(widgetId) {
    commit({ ...dashboard, widgets: dashboard.widgets.filter(widget => widget.id !== widgetId) });
    if (settingsId === widgetId) setSettingsId(null);
  }
  function travel(direction) {
    if (readOnly) return;
    const stack = direction === 'undo' ? edits.past : edits.future;
    const next = stack.at(-1);
    if (!next) return;
    setEdits(
      direction === 'undo'
        ? { past: edits.past.slice(0, -1), present: next, future: [...edits.future, dashboard] }
        : { past: [...edits.past, dashboard], present: next, future: edits.future.slice(0, -1) }
    );
    store.updateDraft(key, next);
    setSettingsId(null);
  }
  function save() {
    if (readOnly) return;
    if (store.saveDashboard(key, dashboard, runs, run.id)) toast.info('대시보드를 저장했습니다.');
    else toast.info(error || '시각화 설정을 확인해 주세요.');
  }
  return (
    <MissionAssistantWorkspace
      context={{
        studentId,
        missionId: mission.id,
        stage: 'visualization',
        datasets: getMissionAssistantDatasetsFromRuns(runs),
      }}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 lg:flex-row">
        <MissionToolContent>
          <aside
            hidden={Boolean(settingsWidget && !readOnly)}
            aria-label="분석 결과 선택"
            className="flex max-h-56 min-h-0 shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface lg:max-h-none lg:w-64"
          >
            <header className="shrink-0 border-b border-border p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className={panelTitleClass}>분석 결과</h2>
                <span className="ml-auto shrink-0 text-xs text-muted">{runs.length}개</span>
                <PanelCloseButton ariaLabel="시각화 패널 닫기" />
              </div>
              <p className="mt-2 text-xs leading-6 text-muted">
                대시보드에 표시할 결과를 추가하세요.
              </p>
            </header>
            <div className="shrink-0 p-3">
              <SearchField
                label="시각화에 사용할 분석 결과 검색"
                value={resultSearch}
                onChange={setResultSearch}
                placeholder="분석 결과 검색"
                compact
              />
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-3">
              {results.map(result => {
                const table = getAnalysisResultTable(result);
                const Icon = analysisTypeIcons[result.analysisType] ?? analysisTypeIcons.basic;
                const used = dashboard.widgets.filter(widget => widget.runId === result.id).length;
                return (
                  <button
                    key={result.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => addResult(result)}
                    aria-label={`${getDashboardRunTitle(result)} 시각화에 추가`}
                    className="flex w-full cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface p-3 text-left hover:border-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Icon size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-6 break-words text-text">
                        {getDashboardRunTitle(result)}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {table.rows.length.toLocaleString('ko-KR')}행 · {table.columns.length}열
                      </span>
                      {used > 0 && (
                        <span className="mt-1 block text-xs text-primary">{used}개 배치됨</span>
                      )}
                    </span>
                    <Plus size={15} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                  </button>
                );
              })}
              {!results.length && (
                <p className="py-8 text-center text-xs text-muted">검색 결과가 없습니다.</p>
              )}
            </div>
          </aside>
          {settingsWidget && !readOnly && (
            <FixedDashboardSettingsDialog
              key={settingsWidget.id}
              dashboard={dashboard}
              widget={settingsWidget}
              runs={runs}
              onClose={() => setSettingsId(null)}
              onApply={updated => {
                commit({
                  ...dashboard,
                  widgets: dashboard.widgets.map(widget =>
                    widget.id === updated.id ? updated : widget
                  ),
                });
                setSettingsId(null);
              }}
            />
          )}
        </MissionToolContent>
        <section
          aria-label="선택한 시각화 배치"
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-background"
        >
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
            <h2 className="text-sm font-semibold">대시보드 구성</h2>
            <span className="text-xs text-muted">선택한 시각화 {dashboard.widgets.length}개</span>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            <FixedDashboardCanvas
              dashboard={dashboard}
              runs={runs}
              readOnly={readOnly}
              onConfigure={id => {
                setSettingsId(id);
                tools?.setActive('stage');
              }}
              onRemove={removeResult}
              onMove={(id, direction) => commit(moveFixedDashboardWidget(dashboard, id, direction))}
            />
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-surface px-4 py-3">
            <div className="mr-auto flex items-center gap-1">
              {[
                [Undo2, '실행 취소', 'undo', edits.past],
                [Redo2, '다시 실행', 'redo', edits.future],
              ].map(([Icon, label, direction, stack]) => (
                <button
                  key={direction}
                  type="button"
                  aria-label={label}
                  disabled={readOnly || !stack.length}
                  onClick={() => travel(direction)}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
                >
                  <Icon size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
            {error && (
              <p role="status" className="w-full text-xs text-muted sm:order-first">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => setPreview(true)}
              className={`${secondaryButtonClass} gap-1.5`}
            >
              <Eye size={15} aria-hidden="true" />
              미리보기
            </button>
            <button
              type="button"
              disabled={readOnly || Boolean(error) || !dirty}
              onClick={save}
              className={`${primaryButtonClass} gap-1.5`}
            >
              <Save size={15} aria-hidden="true" />
              저장
            </button>
          </footer>
        </section>
      </div>
      {preview && (
        <MissionDashboardPreview
          dashboard={dashboard}
          runs={runs}
          onClose={() => setPreview(false)}
        />
      )}
    </MissionAssistantWorkspace>
  );
}
