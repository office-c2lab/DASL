import { useId, useRef, useState } from 'react';
import { verticalCompactor } from 'react-grid-layout/core';
import {
  ChartColumn,
  ChartLine,
  ChartScatter,
  Table2,
  Undo2,
  Redo2,
  Eye,
  Save,
  ScanSearch,
  Heading1,
  Text,
  Minus,
  GripVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import SearchField from '../../../../components/filters/SearchField';
import { filterAnalysisResults } from '../analysis/missionAnalysisResultsList';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { useStudentDashboardStore } from '../../../../stores/useStudentDashboardStore';
import { getAnalysisResultTable } from '../analysis/missionAnalysisResultData';
import {
  createDashboard,
  dashboardUsesDataset,
  DASHBOARD_RESULT_DRAG_TYPE,
  insertDashboardResult,
  insertDashboardComponent,
  dashboardComponents,
  getDashboardLayout,
  getDashboardError,
  getDashboardRunTitle,
  applyDashboardLayout,
} from './missionDashboard';
import MissionDashboardCanvas from './MissionDashboardCanvas';
import MissionDashboardSettingsDialog from './MissionDashboardSettingsDialog';
import MissionDashboardPreview from './MissionDashboardPreview';
import { fitDashboardTextWidgets } from './missionDashboardText';

const icons = {
  bar: ChartColumn,
  horizontal: ChartColumn,
  line: ChartLine,
  scatter: ChartScatter,
  table: Table2,
};
export default function MissionDashboardEditor({ mission, run, history, studentId, readOnly }) {
  const key = JSON.stringify([studentId, mission.id]);
  const store = useStudentDashboardStore();
  const datasetId = run.sourceSnapshot?.datasetId;
  const saved = dashboardUsesDataset(store.saved[key], datasetId) ? store.saved[key] : null;
  const draft = store.drafts[key];
  const ownRunIds = new Set([...history, ...(saved?.runs ?? []), run].map(item => item.id));
  const ownDraft =
    draft &&
    (draft.datasetId === datasetId ||
      (!draft.datasetId &&
        draft.widgets.every(widget => !widget.runId || ownRunIds.has(widget.runId))));
  const [edits, setEdits] = useState(() => ({
    past: [],
    present: structuredClone(
      (ownDraft ? draft : null) ?? saved?.dashboard ?? createDashboard(mission, run)
    ),
    future: [],
  }));
  const dashboard = edits.present;
  const [selectedId, setSelectedId] = useState(dashboard.widgets[0]?.id ?? null);
  const [sourceId, setSourceId] = useState(run.id);
  const [preview, setPreview] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(0);
  const canvasScrollRef = useRef(null);
  const [settingsTarget, setSettingsTarget] = useState(null);
  const [resultSearch, setResultSearch] = useState('');
  const [libraryTab, setLibraryTab] = useState('results');
  const tabsId = useId();
  const [draggedRunId, setDraggedRunId] = useState(null);
  const dragRunRef = useRef(null);
  const [draggedComponentType, setDraggedComponentType] = useState(null);
  const dragComponentRef = useRef(null);
  const runs = [...history, ...(saved?.runs ?? []), run].filter(
    (item, index, all) =>
      item.status === 'success' &&
      item.result &&
      all.findIndex(other => other.id === item.id) === index
  );
  const source = runs.find(item => item.id === sourceId) ?? run;
  const error = getDashboardError(dashboard, runs);
  const dirty =
    !saved ||
    JSON.stringify(saved.dashboard) !== JSON.stringify(dashboard) ||
    saved.completedRunId !== run.id;
  function commit(next) {
    if (readOnly) return;
    const host = canvasScrollRef.current;
    next = fitDashboardTextWidgets(
      next,
      host?.querySelector('.mission-dashboard-grid')?.clientWidth ?? 0,
      host
    );
    next = applyDashboardLayout(next, verticalCompactor.compact(getDashboardLayout(next), 12));
    if (JSON.stringify(next) === JSON.stringify(dashboard)) return;
    setEdits({ past: [...edits.past, dashboard].slice(-40), present: next, future: [] });
    store.updateDraft(key, next);
  }
  function deleteWidget(widgetId) {
    if (readOnly) return;
    commit({ ...dashboard, widgets: dashboard.widgets.filter(widget => widget.id !== widgetId) });
    if (selectedId === widgetId) setSelectedId(null);
  }
  function addResult(result, position, layout) {
    if (readOnly || !runs.some(item => item.id === result.id)) return;
    const next = insertDashboardResult(dashboard, result, position, layout);
    commit(next);
    setSourceId(result.id);
    setSelectedId(next.widgets.at(-1).id);
  }
  function addComponent(type, position, layout) {
    if (readOnly) return;
    const next = insertDashboardComponent(dashboard, type, position, layout);
    if (next === dashboard) return;
    commit(next);
    setSelectedId(next.widgets.at(-1).id);
  }
  function clearDrag() {
    dragRunRef.current = null;
    dragComponentRef.current = null;
    setDraggedRunId(null);
    setDraggedComponentType(null);
  }
  function dropResult(layout, item, event) {
    if (readOnly || !item) return;
    try {
      const payload = JSON.parse(event.dataTransfer?.getData(DASHBOARD_RESULT_DRAG_TYPE) || 'null');
      if (payload?.key !== key) return;
      if (payload.kind === 'component') {
        if (payload.type !== dragComponentRef.current) return;
        addComponent(payload.type, item, layout);
        return;
      }
      const result = runs.find(result => result.id === payload?.runId);
      if (payload?.key !== key || payload.runId !== dragRunRef.current || !result) return;
      addResult(result, item, layout);
    } catch {
      return;
    } finally {
      clearDrag();
    }
  }
  function travel(direction) {
    const stack = direction === 'undo' ? edits.past : edits.future;
    const next = stack.at(-1);
    if (!next || readOnly) return;
    setEdits(
      direction === 'undo'
        ? { past: edits.past.slice(0, -1), present: next, future: [...edits.future, dashboard] }
        : { past: [...edits.past, dashboard], present: next, future: edits.future.slice(0, -1) }
    );
    store.updateDraft(key, next);
    setSelectedId(
      next.widgets.some(widget => widget.id === selectedId)
        ? selectedId
        : (next.widgets[0]?.id ?? null)
    );
  }
  function save() {
    if (readOnly) return;
    if (store.saveDashboard(key, dashboard, runs, run.id)) toast.info('대시보드를 저장했습니다.');
    else toast.info(error || '대시보드 설정을 확인해 주세요.');
  }
  return (
    <>
      <div className="min-h-0 flex-1 overflow-x-auto">
        <div className="grid h-full min-w-[40rem] grid-cols-[15rem_minmax(0,1fr)] gap-3">
          <aside
            aria-label="분석 결과 패널"
            className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div
              role="tablist"
              aria-label="대시보드 자료"
              className="flex shrink-0 border-b border-border"
            >
              {[
                ['results', '분석 결과'],
                ['components', '구성 요소'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  id={`${tabsId}-${value}-tab`}
                  aria-controls={`${tabsId}-${value}-panel`}
                  aria-selected={libraryTab === value}
                  tabIndex={libraryTab === value ? 0 : -1}
                  onClick={() => setLibraryTab(value)}
                  onKeyDown={event => {
                    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                      event.preventDefault();
                      const next =
                        event.key === 'Home'
                          ? 'results'
                          : event.key === 'End'
                            ? 'components'
                            : libraryTab === 'results'
                              ? 'components'
                              : 'results';
                      setLibraryTab(next);
                      document.getElementById(`${tabsId}-${next}-tab`)?.focus();
                    }
                  }}
                  className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center border-b-2 text-sm font-medium ${libraryTab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {libraryTab === 'results' && (
              <>
                <div className="shrink-0 px-3 py-3">
                  <SearchField
                    label="대시보드 분석 결과 검색"
                    value={resultSearch}
                    onChange={setResultSearch}
                    placeholder="분석 결과 검색"
                    compact
                  />
                </div>
                <div
                  role="tabpanel"
                  id={`${tabsId}-results-panel`}
                  aria-labelledby={`${tabsId}-results-tab`}
                  aria-label="분석 결과 목록 스크롤 영역"
                  className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 pb-4"
                >
                  <section className="space-y-2">
                    {filterAnalysisResults(runs, resultSearch).map(result => {
                      const table = getAnalysisResultTable(result);
                      const ResultIcon =
                        result.analysisType === 'outlier'
                          ? ScanSearch
                          : icons[
                              {
                                query: 'table',
                                basic: 'bar',
                                distribution: 'bar',
                                trend: 'line',
                                regional: 'line',
                              }[result.analysisType] ?? 'bar'
                            ];
                      return (
                        <button
                          key={result.id}
                          type="button"
                          aria-pressed={source.id === result.id}
                          disabled={readOnly}
                          draggable={!readOnly}
                          aria-label={`${getDashboardRunTitle(result)} 대시보드에 추가`}
                          title="가운데 대시보드로 드래그하거나 눌러 추가"
                          onDragStart={event => {
                            if (readOnly) {
                              event.preventDefault();
                              return;
                            }
                            dragRunRef.current = result.id;
                            setDraggedRunId(result.id);
                            event.dataTransfer.effectAllowed = 'copy';
                            event.dataTransfer.setData(
                              DASHBOARD_RESULT_DRAG_TYPE,
                              JSON.stringify({ key, runId: result.id })
                            );
                            event.dataTransfer.setData('text/plain', getDashboardRunTitle(result));
                          }}
                          onDragEnd={clearDrag}
                          onClick={() => {
                            if (!dragRunRef.current) addResult(result);
                          }}
                          className={`relative block w-full cursor-grab space-y-1 disabled:cursor-not-allowed active:cursor-grabbing rounded-lg border p-3 pl-11 text-left ${source.id === result.id ? 'border-primary bg-soft-blue' : 'border-border hover:bg-background'}`}
                        >
                          <span className="absolute top-3 left-2 inline-flex size-7 items-center justify-center rounded-lg bg-soft-blue text-primary">
                            <ResultIcon size={16} aria-hidden="true" />
                          </span>
                          <span
                            className="block truncate text-sm font-medium text-text"
                            title={getDashboardRunTitle(result)}
                          >
                            {getDashboardRunTitle(result)}
                          </span>
                          <span
                            className="block truncate text-xs text-muted"
                            title={result.targetName}
                          >
                            {result.targetName} · {table.rows.length.toLocaleString()}행 ·{' '}
                            {table.columns.length}열{table.truncated ? ' · 일부 결과' : ''}
                          </span>
                          {result.id === run.id && (
                            <span className="block text-xs text-primary">현재 확정 결과</span>
                          )}
                        </button>
                      );
                    })}
                    {!filterAnalysisResults(runs, resultSearch).length && (
                      <p className="py-5 text-center text-xs text-muted">검색 결과가 없습니다.</p>
                    )}
                  </section>
                </div>
              </>
            )}
            {libraryTab === 'components' && (
              <div
                role="tabpanel"
                id={`${tabsId}-components-panel`}
                aria-labelledby={`${tabsId}-components-tab`}
                className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3"
              >
                {dashboardComponents.map(component => {
                  const Icon = { heading: Heading1, text: Text, divider: Minus }[component.type];
                  return (
                    <button
                      key={component.type}
                      type="button"
                      aria-label={`${component.label} 구성 요소 추가`}
                      disabled={readOnly}
                      draggable={!readOnly}
                      onClick={() => {
                        if (!dragComponentRef.current) addComponent(component.type);
                      }}
                      onDragStart={event => {
                        if (readOnly) {
                          event.preventDefault();
                          return;
                        }
                        dragComponentRef.current = component.type;
                        dragRunRef.current = null;
                        setDraggedRunId(null);
                        setDraggedComponentType(component.type);
                        event.dataTransfer.effectAllowed = 'copy';
                        event.dataTransfer.setData(
                          DASHBOARD_RESULT_DRAG_TYPE,
                          JSON.stringify({ key, kind: 'component', type: component.type })
                        );
                        event.dataTransfer.setData('text/plain', component.label);
                      }}
                      onDragEnd={clearDrag}
                      title="가운데 대시보드로 드래그하거나 눌러 추가"
                      className="flex min-h-20 w-full cursor-grab items-center gap-3 rounded-lg border border-border bg-surface p-3 text-left active:cursor-grabbing hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                    >
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-text">
                          {component.label}
                        </span>
                        <span className="mt-1 block text-sm leading-5 text-muted">
                          {component.description}
                        </span>
                      </span>
                      <GripVertical
                        size={15}
                        aria-hidden="true"
                        className="shrink-0 text-disabled"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
          <main
            aria-label="대시보드 편집 영역"
            className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-background"
          >
            <div
              ref={canvasScrollRef}
              aria-label="대시보드 캔버스 스크롤 영역"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3"
            >
              <MissionDashboardCanvas
                dashboard={dashboard}
                runs={runs}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onWidgetSettings={widgetId => {
                  setSelectedId(widgetId);
                  setSettingsTarget({ widgetId });
                }}
                onWidgetDelete={deleteWidget}
                readOnly={readOnly}
                draggedRunId={draggedRunId}
                draggedComponentType={draggedComponentType}
                onDropResult={dropResult}
                onWidgetResize={(layout, id, heightChanged) => {
                  let next = applyDashboardLayout(dashboard, layout);
                  if (heightChanged)
                    next = {
                      ...next,
                      widgets: next.widgets.map(widget =>
                        widget.id === id && ['heading', 'text'].includes(widget.type)
                          ? { ...widget, autoHeight: false }
                          : widget
                      ),
                    };
                  commit(next);
                }}
                onLayoutChange={layout => {
                  if (!dragRunRef.current && !dragComponentRef.current)
                    commit(applyDashboardLayout(dashboard, layout));
                }}
              />
            </div>
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-surface px-3 py-3">
              <div className="mr-auto flex gap-1">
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
                    className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-surface disabled:cursor-not-allowed disabled:text-disabled"
                  >
                    <Icon size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => {
                  setPreviewWidth(
                    canvasScrollRef.current?.querySelector('.mission-dashboard-grid')
                      ?.clientWidth ?? 0
                  );
                  setPreview(true);
                }}
              >
                <Eye size={15} aria-hidden="true" className="mr-1.5" />
                미리보기
              </button>
              <button
                type="button"
                disabled={readOnly || Boolean(error) || !dirty}
                title={error || undefined}
                className={primaryButtonClass}
                onClick={save}
              >
                <Save size={15} aria-hidden="true" className="mr-1.5" />
                저장
              </button>
            </footer>
          </main>
        </div>
      </div>
      {settingsTarget && (
        <MissionDashboardSettingsDialog
          dashboard={dashboard}
          runs={runs}
          widgetId={settingsTarget.widgetId}
          readOnly={readOnly}
          onApply={commit}
          onDelete={deleteWidget}
          onClose={() => setSettingsTarget(null)}
        />
      )}
      {preview && (
        <MissionDashboardPreview
          dashboard={dashboard}
          runs={runs}
          canvasWidth={previewWidth}
          onClose={() => setPreview(false)}
        />
      )}
    </>
  );
}
