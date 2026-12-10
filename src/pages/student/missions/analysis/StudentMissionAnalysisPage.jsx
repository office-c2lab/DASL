import {
  analysisWorkspaceMatchesRun,
  createAnalysisSourceSnapshot,
  getMissionAnalysisCompletion,
  getAnalysisRunReadiness,
} from './missionAnalysisState';
import {
  DEFAULT_OUTLIER_SETTINGS,
  getOutlierSettings,
  validateOutlierSettings,
} from './missionOutlierAnalysis';
import {
  validateAnalysisFilters,
  validateAnalysisMetricSettings,
  analysisGroupColumns,
} from './missionAnalysisConditions';
import {
  getNoCodeQueryColumns,
  noCodeColumns,
  runMissionNoCodeAnalysis,
} from './missionNoCodeAnalysis';
import MissionAssistantWorkspace from '../../../../layout/MissionAssistantWorkspace';
import MissionAiAssistantButton from '../shared/MissionAiAssistantButton';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { studentMissions } from '../shared/studentMissionData';
import { getLinkageDatasetReadiness } from '../linkage/missionLinkage';
import { getMissionLinkageCompletion } from '../linkage/missionLinkageState';
import MissionSourceData from '../shared/MissionSourceData';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import useMissionLinkageTables from '../../../../hooks/useMissionLinkageTables';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { getMissionAnalysisKey, getAnalysisTargets, getAnalysisColumns } from './missionAnalysis';
import MissionAnalysisTargetData from './MissionAnalysisTargetData';
import MissionAnalysisSettings from './MissionAnalysisSettings';
import MissionAnalysisResults from './MissionAnalysisResults';
import MissionAnalysisHistory from './MissionAnalysisHistory';
import { DEFAULT_ANALYSIS_SQL } from './missionSqlAnalysis';
import { runMissionSql } from './runMissionSql';
import { isStudentGeneratedDataset } from '../dataset/studentGeneratedDatasets';
import ConfirmDialog from '../../../../components/dialogs/ConfirmDialog';
import { getAnalysisResultName, getCompletedAnalysisRuns } from './missionAnalysisResultsList';

function AnalysisWorkspace({ mission }) {
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const datasets = useMissionDatasets(mission.id);
  const missionState = useStudentMissionStore();
  const prepared = datasets.filter(
    dataset => getLinkageDatasetReadiness(dataset, studentId, mission.id, missionState).allowed
  );
  const tables = useMissionLinkageTables(prepared, studentId, mission.id);
  const completion = getMissionLinkageCompletion(datasets, studentId, mission.id, missionState);
  const targets = getAnalysisTargets(
    mission,
    tables.inputs,
    completion,
    Object.values(missionState.studentDatasets[studentId] ?? {}).filter(
      dataset =>
        isStudentGeneratedDataset(dataset) &&
        dataset.ownerStudentId === studentId &&
        dataset.missionId === mission.id
    )
  );
  const analysisState = useStudentAnalysisStore();
  const key = getMissionAnalysisKey(studentId, mission.id);
  const workspace = analysisState.workspaces[key];
  const history = analysisState.runs[key] ?? [];
  const selected =
    targets.find(
      target =>
        target.id === workspace?.selection?.id &&
        target.fingerprint === workspace.selection.fingerprint
    ) ??
    targets.find(target => target.id === workspace?.selection?.id) ??
    targets.find(target => target.id === `linked:${completion?.id}`) ??
    targets.findLast(target => target.kind === 'linked') ??
    targets[0];
  const matches =
    selected &&
    workspace?.selection?.id === selected.id &&
    workspace.selection.fingerprint === selected.fingerprint;
  const columns = matches ? (workspace.columns ?? []) : [];
  const tab = workspace?.tab ?? 'source';
  const method = matches ? (workspace.analysisMethod ?? 'basic') : 'basic';
  const sql = matches ? (workspace.sql ?? DEFAULT_ANALYSIS_SQL) : DEFAULT_ANALYSIS_SQL;
  const analysisType = matches ? (workspace.analysisType ?? 'basic') : 'basic';
  const dimension = matches ? (workspace.dimension ?? '') : '';
  const filters = matches ? (workspace.filters ?? []) : [];
  const groupBy = analysisGroupColumns(matches ? workspace.groupBy : undefined);
  const aggregations = matches ? (workspace.aggregations ?? []) : [];
  const outlierSettings = getOutlierSettings(matches ? workspace.outlierSettings : undefined);
  let conditionsError = '';
  try {
    if (selected && method !== 'sql') {
      validateAnalysisFilters(selected, filters);
      if (analysisType === 'query') getNoCodeQueryColumns(selected, columns);
      if (analysisType === 'outlier') validateOutlierSettings(outlierSettings);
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
      : analysisType === 'correlation'
        ? columns.length === 2 && columns.every(Boolean) && columns[0] !== columns[1]
        : columns.length === 1 &&
          Boolean(columns[0]) &&
          (!['trend', 'regional'].includes(analysisType) || Boolean(dimension)));
  const currentRun = history.find(
    run =>
      run.id === workspace?.activeRunId &&
      run.status !== 'error' &&
      run.fingerprint === selected?.fingerprint &&
      analysisWorkspaceMatchesRun(workspace, run)
  );
  const viewedRun = history.find(run => run.id === workspace?.viewedRunId && run.result);
  const displayedRun = viewedRun ?? currentRun;
  const completedRun = getMissionAnalysisCompletion(
    datasets,
    studentId,
    mission.id,
    missionState,
    analysisState
  );
  const resultReadiness = getAnalysisRunReadiness(currentRun);
  const allowedColumns = getAnalysisColumns(selected);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteRunIds, setDeleteRunIds] = useState([]);
  const deleteTargets = history.filter(run => deleteRunIds.includes(run.id));
  const executionRef = useRef(null);
  useEffect(() => () => executionRef.current?.abort(), []);
  function update(patch) {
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
      outlierSettings,
      sql,
      ...patch,
    });
    setError('');
  }
  function select(target) {
    analysisState.updateWorkspace(key, {
      selection: { id: target.id, fingerprint: target.fingerprint },
      columns: [],
      analysisMethod: 'basic',
      analysisType: 'basic',
      dimension: '',
      filters: [],
      groupBy: [],
      aggregations: [],
      outlierSettings: { ...DEFAULT_OUTLIER_SETTINGS },
      sql: DEFAULT_ANALYSIS_SQL,
      tab: 'source',
      activeRunId: null,
      viewedRunId: null,
    });
    setError('');
  }
  function loadRun(run) {
    if (readOnly || busy) return;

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
      analysisMethod: run.method ?? 'basic',
      analysisType: run.analysisType ?? 'basic',
      dimension: run.dimension ?? '',
      filters: run.method === 'sql' ? filters : structuredClone(run.filters ?? []),
      groupBy: analysisGroupColumns(run.groupBy),
      aggregations: structuredClone(run.aggregations ?? []),
      outlierSettings: getOutlierSettings(run.outlierSettings),
      sql: run.sql ?? DEFAULT_ANALYSIS_SQL,
      activeRunId: dataChanged || run.status === 'error' ? null : run.id,
      tab: 'settings',
      viewedRunId: null,
    });
    setError('');
  }
  async function execute() {
    if (readOnly || !selected || busy || executionRef.current) return;
    const controller = new AbortController();
    executionRef.current = controller;
    const record = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      targetId: selected.id,
      targetName: selected.name,
      fingerprint: selected.fingerprint,
      sourceSnapshot: createAnalysisSourceSnapshot(selected, datasets),
      columns: [...columns],
      method,
      filters: method === 'sql' ? [] : structuredClone(filters),
      ...(method === 'sql'
        ? { sql }
        : {
            analysisType,
            dimension,
            groupBy,
            aggregations: structuredClone(aggregations),
            outlierSettings: structuredClone(outlierSettings),
          }),
    };
    const isCurrent = () =>
      analysisWorkspaceMatchesRun(useStudentAnalysisStore.getState().workspaces[key], record);
    update({});
    setBusy(true);
    try {
      const result =
        method === 'sql'
          ? await runMissionSql(selected, sql, { signal: controller.signal })
          : runMissionNoCodeAnalysis(selected, {
              type: analysisType,
              columns,
              dimension,
              groupBy,
              aggregations: ['basic', 'trend', 'regional'].includes(analysisType)
                ? aggregations
                : undefined,
              filters,
              outlierSettings,
            });
      if (controller.signal.aborted) return;
      analysisState.saveRun(
        key,
        { ...record, result, status: 'success' },
        { activate: isCurrent() }
      );
      toast.info('분석을 실행했습니다.');
    } catch (cause) {
      if (cause.name === 'AbortError') return;
      analysisState.saveRun(
        key,
        { ...record, result: null, status: 'error', error: cause.message },
        { activate: false }
      );
      if (isCurrent()) {
        update({ activeRunId: null });
        setError(cause.message);
      }
    } finally {
      if (executionRef.current === controller) {
        executionRef.current = null;
        setBusy(false);
      }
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
            filters: method === 'sql' ? [] : filters,
            groupBy,
            aggregations,
            outlierSettings,
            ...(method === 'sql' ? { sql } : {}),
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
                ['settings', '분석 설정'],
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
                </button>
              ))}
            </div>
            <MissionAiAssistantButton />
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
                  <p>전처리가 완료된 데이터셋이 없습니다.</p>
                  <Link
                    to={getStudentMissionDestination(mission.id, 'dataset').to}
                    className={secondaryButtonClass}
                  >
                    데이터 선택
                  </Link>
                </>
              )}
            </div>
          ) : tab === 'source' ? (
            <>
              {tables.error && (
                <p role="alert" className="mt-3 text-xs text-primary">
                  {tables.error}
                </p>
              )}
              <MissionAnalysisTargetData
                targets={targets}
                missionId={mission.id}
                selected={selected}
                onSelect={select}
                previewId={workspace?.previewTargetId}
                onPreview={id => analysisState.updateWorkspace(key, { previewTargetId: id })}
              />
            </>
          ) : tab === 'settings' ? (
            <MissionAnalysisSettings
              target={selected}
              method={method}
              sql={sql}
              columns={columns}
              allowedColumns={allowedColumns}
              analysisType={analysisType}
              dimension={dimension}
              outlierSettings={outlierSettings}
              onOutlierSettings={next => update({ outlierSettings: next, activeRunId: null })}
              filters={filters}
              groupBy={groupBy}
              aggregations={aggregations}
              onFilters={next => update({ filters: next, activeRunId: null })}
              onGroupBy={next => update({ groupBy: next, activeRunId: null })}
              onAggregations={next => update({ aggregations: next, activeRunId: null })}
              onType={type =>
                update({
                  analysisType: type,
                  columns: type === 'query' ? noCodeColumns(selected) : [],
                  dimension: '',
                  groupBy: [],
                  activeRunId: null,
                })
              }
              onDimension={next =>
                update({
                  dimension: next,
                  groupBy: groupBy.filter(column => column !== next),
                  activeRunId: null,
                })
              }
              onMethod={analysisMethod => update({ analysisMethod, activeRunId: null })}
              onSql={next => update({ sql: next, activeRunId: null })}
              onColumns={next => update({ columns: next, activeRunId: null })}
              disabled={readOnly || busy}
            />
          ) : tab === 'result' ? (
            <MissionAnalysisResults
              run={displayedRun}
              onChartSettingsChange={patch =>
                analysisState.updateChartSettings(key, displayedRun.id, patch)
              }
              historical={Boolean(viewedRun)}
              confirmed={displayedRun?.id === completedRun?.id}
            />
          ) : (
            <MissionAnalysisHistory
              history={getCompletedAnalysisRuns(history, analysisState.completions[key])}
              onView={run =>
                analysisState.updateWorkspace(key, { viewedRunId: run.id, tab: 'result' })
              }
              confirmedRunId={completedRun?.id}
              disabled={readOnly || busy}
              onDelete={run => setDeleteRunIds([run.id])}
              onDeleteSelected={setDeleteRunIds}
              onRename={(run, name) =>
                !readOnly && !busy && analysisState.renameRun(key, run.id, name)
              }
            />
          )}
          {tab !== 'history' && (
            <footer className="mt-4 flex shrink-0 items-center justify-end gap-3 border-t border-border pt-4">
              {viewedRun && (
                <button
                  type="button"
                  disabled={
                    readOnly || busy || !targets.some(target => target.id === viewedRun.targetId)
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
                !resultReadiness.allowed && (
                  <p className="mr-auto text-xs text-muted">{resultReadiness.reason}</p>
                )}
              {tab === 'settings' ? (
                <button
                  type="button"
                  disabled={
                    readOnly ||
                    busy ||
                    Boolean(conditionsError) ||
                    (method === 'sql' ? !sql.trim() : !noCodeReady)
                  }
                  onClick={execute}
                  className={primaryButtonClass}
                >
                  {busy ? '분석 실행 중' : '분석 실행'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => update({ tab: 'settings', viewedRunId: null })}
                  className={primaryButtonClass}
                >
                  분석 설정
                </button>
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
                    completedRun?.id === currentRun.id
                  }
                  onClick={() => {
                    if (!readOnly && !busy && analysisState.completeRun(key, currentRun.id))
                      toast.info(
                        '분석 결과를 확정했습니다. 시각화 및 대시보드 단계로 이동할 수 있습니다.'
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
        previous="linkageSettings"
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
  const mission = studentMissions.find(item => item.id === missionId);
  if (!mission) return <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>;
  return <AnalysisWorkspace key={mission.id} mission={mission} />;
}
