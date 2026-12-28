import PanelCloseButton from '../../../../components/panels/PanelCloseButton';
import { panelTitleClass } from '../../../../layout/panelStyles';
import { v4 as uuidv4 } from 'uuid';
import {
  analysisWorkspaceMatchesRun,
  getActiveAnalysisRun,
  createAnalysisSourceSnapshot,
  getMissionAnalysisCompletion,
  getAnalysisRunReadiness,
} from './missionAnalysisState';
import {
  validateAnalysisFilters,
  validateAnalysisMetricSettings,
  analysisGroupColumns,
} from './missionAnalysisConditions';
import {
  getNoCodeQueryColumns,
  noCodeColumns,
  runMissionNoCodeAnalysis,
  noCodeAnalysisTypes,
} from './missionNoCodeAnalysis';
import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import MissionToolContent from '../../../../layout/MissionToolContent';
import { MissionToolsContext } from '../../../../components/assistant/missionToolsContext';
import { useContext, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useStudentMissionDefinition from '../../../../hooks/useStudentMissionDefinition';
import { getAnalysisDatasetReadiness } from './analysisDatasetReadiness.js';
import MissionSourceData from '../shared/MissionSourceData';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import useMissionAnalysisTables from '../../../../hooks/useMissionAnalysisTables';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { getMissionAnalysisKey, getAnalysisTargets } from './missionAnalysis';
import { getSelectedMissionDataset } from '../dataset/studentMissionDatasetData';
import MissionAnalysisSettings from './MissionAnalysisSettings';
import MissionAnalysisResults from './MissionAnalysisResults';
import { getAnalysisResultTable } from './missionAnalysisResultData';
import MissionAnalysisTypeGuideDialog from './MissionAnalysisTypeGuideDialog';
import MissionAnalysisHistory from './MissionAnalysisHistory';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import { getAnalysisResultName, getCompletedAnalysisRuns } from './missionAnalysisResultsList';

function AnalysisWorkspace({ mission }) {
  const tools = useContext(MissionToolsContext);
  const [guideOpen, setGuideOpen] = useState(false);
  const openSettings = () => tools?.setActive('stage');
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(mission.id);
  const missionState = useStudentMissionStore();
  const dataset = getSelectedMissionDataset(datasets, studentId, mission.id, missionState);
  const prepared =
    dataset && getAnalysisDatasetReadiness(dataset, studentId, mission.id, missionState).allowed
      ? [dataset]
      : [];
  const tables = useMissionAnalysisTables(prepared, studentId, mission.id);
  const targets = getAnalysisTargets(mission, tables.inputs);
  const analysisState = useStudentAnalysisStore();
  const key = getMissionAnalysisKey(studentId, mission.id);
  const [roundView, setRoundView] = useState({});
  const workspace = mission.readOnlyRound
    ? { ...analysisState.workspaces[key], ...roundView }
    : analysisState.workspaces[key];
  const history = (analysisState.runs[key] ?? []).filter(
    run => run.sourceSnapshot?.datasetId === dataset?.id
  );
  const resultHistory = getCompletedAnalysisRuns(history, analysisState.completions[key]);
  const selected = targets[0];
  const matches =
    selected &&
    workspace?.selection?.id === selected.id &&
    workspace.selection.fingerprint === selected.fingerprint;
  const columns = matches ? (workspace.columns ?? []) : [];
  const tab = workspace?.tab ?? 'source';
  const method = 'basic';
  const analysisType = matches ? (workspace.analysisType ?? 'basic') : 'basic';
  const dimension = matches ? (workspace.dimension ?? '') : '';
  const filters = matches ? (workspace.filters ?? []) : [];
  const groupBy =
    analysisType === 'basic' ? analysisGroupColumns(matches ? workspace.groupBy : undefined) : [];
  const aggregations = matches ? (workspace.aggregations ?? []) : [];
  let conditionsError = '';
  try {
    if (selected) {
      validateAnalysisFilters(selected, filters);
      if (analysisType === 'query') getNoCodeQueryColumns(selected, columns);
      if (['basic', 'trend', 'regional'].includes(analysisType))
        validateAnalysisMetricSettings(selected, analysisType, groupBy, dimension, aggregations);
    }
  } catch (cause) {
    conditionsError = cause.message;
  }
  const noCodeReady =
    (analysisType === 'query' && columns.length > 0) ||
    (['basic', 'trend', 'regional'].includes(analysisType)
      ? aggregations.length > 0 && (analysisType === 'basic' || Boolean(dimension))
      : columns.length === 1 &&
        Boolean(columns[0]) &&
        (!['trend', 'regional'].includes(analysisType) || Boolean(dimension)));
  const currentRun = getActiveAnalysisRun({ history, workspace, target: selected });
  const unexecutedChanges = Boolean(
    currentRun && !analysisWorkspaceMatchesRun(workspace, currentRun)
  );
  const viewedRun = history.find(run => run.id === workspace?.viewedRunId && run.result);
  const displayedRun = viewedRun ?? currentRun;
  const resultTable = getAnalysisResultTable(displayedRun);
  const completedRun = getMissionAnalysisCompletion(
    datasets,
    studentId,
    mission.id,
    missionState,
    analysisState
  );
  const resultReadiness = getAnalysisRunReadiness(currentRun);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteRunIds, setDeleteRunIds] = useState([]);
  const deleteTargets = history.filter(run => deleteRunIds.includes(run.id));
  function update(patch) {
    if (mission.readOnlyRound) {
      setRoundView(current => ({
        ...current,
        ...Object.fromEntries(
          Object.entries(patch).filter(([field]) => ['tab', 'viewedRunId'].includes(field))
        ),
      }));
      return;
    }
    if (!selected) {
      analysisState.updateWorkspace(key, patch);
      setError('');
      return;
    }
    analysisState.updateWorkspace(key, {
      selection: { id: selected.id, fingerprint: selected.fingerprint },
      columns,
      analysisMethod: method,
      analysisType,
      dimension,
      filters,
      groupBy,
      aggregations,
      ...patch,
    });
    setError('');
  }
  function loadRun(run) {
    if (
      readOnly ||
      busy ||
      (run.method && run.method !== 'basic') ||
      !noCodeAnalysisTypes.some(item => item.id === (run.analysisType ?? 'basic'))
    )
      return;

    const target = targets.find(item => item.id === run.targetId);
    if (!target) return;
    const dataChanged = target.fingerprint !== run.fingerprint;
    if (dataChanged)
      toast.info(
        '이전 실행 이후 데이터가 변경되었습니다. 현재 데이터에 이전 분석 조건을 적용합니다.'
      );
    analysisState.updateWorkspace(key, {
      selection: { id: target.id, fingerprint: target.fingerprint },
      columns:
        run.analysisType === 'query' && !run.columns?.length
          ? noCodeColumns(target)
          : (run.columns ?? []),
      analysisMethod: 'basic',
      analysisType: run.analysisType ?? 'basic',
      dimension: run.dimension ?? '',
      filters: structuredClone(run.filters ?? []),
      groupBy: analysisGroupColumns(run.groupBy),
      aggregations: structuredClone(run.aggregations ?? []),
    });
    setError('');
    openSettings();
  }
  function execute() {
    if (readOnly || !selected || busy) return;
    const record = {
      id: uuidv4(),
      savedAt: new Date().toISOString(),
      targetId: selected.id,
      targetName: selected.name,
      fingerprint: selected.fingerprint,
      sourceSnapshot: createAnalysisSourceSnapshot(selected, datasets),
      columns: [...columns],
      method,
      filters: structuredClone(filters),
      analysisType,
      dimension,
      groupBy,
      aggregations: structuredClone(aggregations),
    };
    const isCurrent = () =>
      analysisWorkspaceMatchesRun(useStudentAnalysisStore.getState().workspaces[key], record);
    update({});
    setBusy(true);
    try {
      const result = runMissionNoCodeAnalysis(selected, {
        type: analysisType,
        columns,
        dimension,
        groupBy,
        aggregations: ['basic', 'trend', 'regional'].includes(analysisType)
          ? aggregations
          : undefined,
        filters,
      });
      analysisState.saveRun(
        key,
        { ...record, result, status: 'success' },
        { activate: isCurrent() }
      );
      toast.info('분석을 실행했습니다.');
    } catch (cause) {
      analysisState.saveRun(
        key,
        { ...record, result: null, status: 'error', error: cause.message },
        { activate: false }
      );
      if (isCurrent()) {
        setError(cause.message);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex h-[calc(100dvh-6rem)] min-h-0 flex-col sm:h-[calc(100dvh-7.25rem)]">
      <h1 className="sr-only">데이터 분석</h1>
      <MissionAssistantWorkspace
        context={{
          studentId,
          missionId: mission.id,
          missionTitle: mission.title,
          stage: 'analysis',
          datasets: selected
            ? [
                {
                  id: selected.id,
                  name: selected.name,
                  fingerprint: selected.fingerprint,
                  versionId: selected.source.versionId,
                  columns: selected.source.columns,
                  rowCount: selected.source.rows.length,
                  columnCount: selected.source.columns.length,
                },
              ]
            : [],
          settings: {
            columns,
            tab,
            method,
            analysisType,
            dimension,
            filters,
            groupBy,
            aggregations,
          },
        }}
      >
        <section
          aria-label="데이터 분석 작업 영역"
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border">
            <div aria-label="분석 보기" className="flex min-w-0 flex-1 gap-5 overflow-x-auto">
              {[
                ['source', '분석 대상 데이터'],
                ['result', '분석 결과'],
                ['history', '분석 결과 목록'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() =>
                    update({ tab: value, ...(value === 'result' ? { viewedRunId: null } : {}) })
                  }
                  disabled={!selected && value === 'settings'}
                  className={`shrink-0 cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'} disabled:cursor-not-allowed disabled:text-disabled`}
                >
                  {label}
                  {value === 'history' && (
                    <span className="ml-1.5 tabular-nums">{resultHistory.length}</span>
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-haspopup="dialog"
              className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg border-b-2 border-surface pb-3 text-sm font-medium text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              분석 유형 안내 <CircleHelp size={16} aria-hidden="true" />
            </button>
          </div>
          {tables.loading && tab !== 'history' && !viewedRun ? (
            <MissionSourceData
              datasetName="분석"
              dataLabel="분석 대상 데이터"
              source={{ loading: true }}
            />
          ) : !selected && tab !== 'history' && !(tab === 'result' && viewedRun) ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-8 text-center text-sm text-muted">
              {tables.error ? (
                <MissionSourceData
                  datasetName="분석"
                  source={{ error: tables.error, retry: tables.retry }}
                />
              ) : (
                <>
                  <p>
                    {dataset
                      ? '선택한 데이터셋의 전처리를 완료해 주세요.'
                      : '데이터 선택에서 실습에 사용할 데이터셋을 먼저 선택해 주세요.'}
                  </p>
                  <Link
                    to={getStudentMissionDestination(mission.id, 'dataset').to}
                    className={secondaryButtonClass}
                  >
                    데이터 선택
                  </Link>
                </>
              )}
            </div>
          ) : tab === 'source' || tab === 'settings' ? (
            <>
              {tables.error && (
                <p role="alert" className="mt-3 text-xs text-primary">
                  {tables.error}
                </p>
              )}
              <div className="flex min-h-0 flex-1 flex-col gap-3 pt-4">
                <MissionSourceData
                  datasetName={selected.name}
                  dataLabel="분석 대상 데이터"
                  source={selected.source}
                />
              </div>
            </>
          ) : tab === 'result' ? (
            <MissionAnalysisResults
              run={displayedRun}
              historical={Boolean(viewedRun)}
              onChartSettingsChange={
                readOnly
                  ? undefined
                  : patch => analysisState.updateChartSettings(key, displayedRun.id, patch)
              }
            />
          ) : (
            <MissionAnalysisHistory
              history={resultHistory}
              onView={run =>
                mission.readOnlyRound
                  ? setRoundView({ viewedRunId: run.id, tab: 'result' })
                  : analysisState.updateWorkspace(key, { viewedRunId: run.id, tab: 'result' })
              }
              disabled={readOnly || busy}
              onDelete={run => setDeleteRunIds([run.id])}
              onRename={(run, name) =>
                !readOnly && !busy && analysisState.renameRun(key, run.id, name)
              }
            />
          )}
          {tab !== 'history' && (
            <footer
              className={`flex shrink-0 flex-wrap items-center justify-end gap-3 ${tab === 'source' ? 'pt-5' : 'mt-4 border-t border-border pt-4'}`}
            >
              {tab === 'source' && selected && (
                <p role="status" className="mr-auto min-w-0 text-xs text-muted tabular-nums">
                  전체 {selected.source.rows.length.toLocaleString('ko-KR')}행 ·{' '}
                  {selected.source.columns.length.toLocaleString('ko-KR')}개 컬럼
                </p>
              )}

              {viewedRun && (
                <button
                  type="button"
                  disabled={
                    readOnly ||
                    busy ||
                    (viewedRun.method && viewedRun.method !== 'basic') ||
                    !noCodeAnalysisTypes.some(
                      item => item.id === (viewedRun.analysisType ?? 'basic')
                    ) ||
                    !targets.some(target => target.id === viewedRun.targetId)
                  }
                  onClick={() => loadRun(viewedRun)}
                  className={secondaryButtonClass}
                >
                  조건 불러오기
                </button>
              )}
              {(error || (tab === 'settings' && conditionsError)) && (
                <p
                  role="alert"
                  className="mr-auto max-h-20 min-w-0 overflow-y-auto text-xs wrap-anywhere text-primary"
                >
                  {error || conditionsError}
                </p>
              )}
              {!error &&
                tab === 'result' &&
                !viewedRun &&
                currentRun &&
                (unexecutedChanges || !resultReadiness.allowed) && (
                  <p role="status" className="mr-auto text-xs text-muted">
                    {unexecutedChanges
                      ? '설정이 변경되었습니다. 분석 실행 후 결과를 확정해 주세요.'
                      : resultReadiness.reason}
                  </p>
                )}
              {tab === 'result' && !viewedRun && currentRun && (
                <button
                  type="button"
                  disabled={
                    readOnly ||
                    busy ||
                    tables.loading ||
                    Boolean(tables.error) ||
                    !resultReadiness.allowed ||
                    unexecutedChanges ||
                    completedRun?.id === currentRun.id
                  }
                  onClick={() => {
                    if (!readOnly && !busy && analysisState.completeRun(key, currentRun.id))
                      toast.info(
                        '분석 결과를 확정했습니다. 시각화 및 보고서 작성 단계로 이동할 수 있습니다.'
                      );
                  }}
                  className={primaryButtonClass}
                >
                  분석 완료
                </button>
              )}
            </footer>
          )}
        </section>
        {guideOpen && (
          <MissionAnalysisTypeGuideDialog
            initialType={analysisType}
            onClose={() => setGuideOpen(false)}
          />
        )}
        {selected && (
          <MissionToolContent>
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
              <h2 className={panelTitleClass}>분석 설정</h2>
              <PanelCloseButton ariaLabel="분석 설정 패널 닫기" />
            </header>
            <MissionAnalysisSettings
              target={selected}
              columns={columns}
              analysisType={analysisType}
              dimension={dimension}
              filters={filters}
              groupBy={groupBy}
              aggregations={aggregations}
              onFilters={next => update({ filters: next })}
              onGroupBy={next => update({ groupBy: next })}
              onAggregations={next => update({ aggregations: next })}
              onType={type =>
                update({
                  analysisType: type,
                  columns: type === 'query' ? noCodeColumns(selected) : [],
                  dimension: '',
                  groupBy: [],
                })
              }
              onDimension={next =>
                update({
                  dimension: next,
                  groupBy: groupBy.filter(column => column !== next),
                })
              }
              onColumns={next => update({ columns: next })}
              disabled={readOnly || busy}
            />
            <footer className="shrink-0 space-y-3 border-t border-border bg-surface px-5 py-4">
              <button
                type="button"
                disabled={readOnly || busy || Boolean(conditionsError) || !noCodeReady}
                onClick={execute}
                className={`${primaryButtonClass} w-full`}
              >
                {busy ? '분석 실행 중' : '분석 실행'}
              </button>
            </footer>
          </MissionToolContent>
        )}
      </MissionAssistantWorkspace>
      {deleteTargets.length > 0 && (
        <ConfirmDialog
          title="분석 결과 삭제"
          description={
            <>
              <p>
                {deleteTargets.length === 1
                  ? `‘${getAnalysisResultName(deleteTargets[0])}’ 결과를 삭제하시겠습니까?`
                  : `선택한 분석 결과 ${deleteTargets.length}개를 삭제하시겠습니까?`}
              </p>
              {deleteTargets.some(run => analysisState.completions[key]?.runId === run.id) && (
                <p className="mt-2">현재 확정된 결과를 삭제하면 분석 완료 상태도 해제됩니다.</p>
              )}
              <p className="mt-2">
                삭제한 결과는 복구할 수 없습니다. 저장된 대시보드에 포함된 결과는 유지됩니다.
              </p>
            </>
          }
          confirmLabel="삭제"
          destructive
          disabled={readOnly || busy}
          onCancel={() => setDeleteRunIds([])}
          onConfirm={() => {
            if (readOnly || busy) return;
            if (
              analysisState.deleteRuns(
                key,
                deleteTargets.map(run => run.id)
              )
            )
              toast.info('분석 결과를 삭제했습니다.');
            setDeleteRunIds([]);
          }}
        />
      )}
      <StudentMissionActionBar
        missionId={mission.id}
        current="analysis"
        previous="preprocessing"
        next="visualization"
        nextDisabled={!completedRun}
        nextDisabledReason="현재 분석 결과를 확인하고 분석 완료를 눌러 주세요."
        reserveClassName="h-0"
      />
    </section>
  );
}

export default function StudentMissionAnalysisPage() {
  const { missionId } = useParams();
  const mission = useStudentMissionDefinition(missionId);
  if (!mission) return <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>;
  return <AnalysisWorkspace key={mission.id} mission={mission} />;
}
