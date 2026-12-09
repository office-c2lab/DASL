import {
  DEFAULT_OUTLIER_SETTINGS,
  getOutlierSettings,
  validateOutlierSettings,
} from './missionOutlierAnalysis';
import {
  validateAnalysisFilters,
  validateAnalysisMetricSettings,
} from './missionAnalysisConditions';
import { runMissionNoCodeAnalysis } from './missionNoCodeAnalysis';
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
    datasets.filter(isStudentGeneratedDataset)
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
    targets.find(target => target.id === `linked:${completion?.id}`) ??
    targets.findLast(target => target.kind === 'linked') ??
    targets[0];
  const matches =
    selected &&
    workspace?.selection?.id === selected.id &&
    workspace.selection.fingerprint === selected.fingerprint;
  const columns = matches ? (workspace.columns ?? []) : [];
  const tab = matches ? (workspace.tab ?? 'source') : 'source';
  const method = matches ? (workspace.analysisMethod ?? 'basic') : 'basic';
  const sql = matches ? (workspace.sql ?? DEFAULT_ANALYSIS_SQL) : DEFAULT_ANALYSIS_SQL;
  const analysisType = matches ? (workspace.analysisType ?? 'basic') : 'basic';
  const dimension = matches ? (workspace.dimension ?? '') : '';
  const filters = matches ? (workspace.filters ?? []) : [];
  const groupBy = matches ? (workspace.groupBy ?? '') : '';
  const aggregations = matches ? (workspace.aggregations ?? []) : [];
  const outlierSettings = getOutlierSettings(matches ? workspace.outlierSettings : undefined);
  let conditionsError = '';
  try {
    if (selected && method !== 'sql') {
      validateAnalysisFilters(selected, filters);
      if (analysisType === 'outlier') validateOutlierSettings(outlierSettings);
      if (['basic', 'trend', 'regional'].includes(analysisType))
        validateAnalysisMetricSettings(selected, analysisType, groupBy, dimension, aggregations);
    }
  } catch (cause) {
    conditionsError = cause.message;
  }
  const noCodeReady = ['basic', 'trend', 'regional'].includes(analysisType)
    ? aggregations.length > 0 && (analysisType === 'basic' || Boolean(dimension))
    : analysisType === 'correlation'
      ? columns.length === 2 && columns.every(Boolean) && columns[0] !== columns[1]
      : columns.length === 1 &&
        Boolean(columns[0]) &&
        (!['trend', 'regional'].includes(analysisType) || Boolean(dimension));
  const currentRun = history.find(
    run =>
      run.id === workspace?.activeRunId &&
      run.targetId === selected?.id &&
      run.fingerprint === selected.fingerprint &&
      run.status !== 'error' &&
      (run.method ?? 'basic') === method &&
      (method === 'sql'
        ? !run.filters?.length
        : JSON.stringify(run.filters ?? []) === JSON.stringify(filters)) &&
      (method === 'sql'
        ? run.sql === sql
        : (run.analysisType ?? 'basic') === analysisType &&
          (run.dimension ?? '') === dimension &&
          (run.groupBy ?? '') === groupBy &&
          JSON.stringify(run.aggregations ?? []) === JSON.stringify(aggregations) &&
          (analysisType !== 'outlier' ||
            JSON.stringify(getOutlierSettings(run.outlierSettings)) ===
              JSON.stringify(outlierSettings)) &&
          JSON.stringify(run.columns) === JSON.stringify(columns))
  );
  const allowedColumns = getAnalysisColumns(selected);
  const readOnly = !['notStarted', 'inProgress'].includes(mission.status);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const executionRef = useRef(null);
  useEffect(() => () => executionRef.current?.abort(), []);
  function update(patch) {
    if (!selected) return;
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
      groupBy: '',
      aggregations: [],
      outlierSettings: { ...DEFAULT_OUTLIER_SETTINGS },
      sql: DEFAULT_ANALYSIS_SQL,
      tab: 'source',
      activeRunId: null,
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
    const isCurrent = () => {
      const current = useStudentAnalysisStore.getState().workspaces[key];
      return (
        current?.selection?.id === selected.id &&
        current.selection.fingerprint === selected.fingerprint &&
        (current.analysisMethod ?? 'basic') === method &&
        (method === 'sql' || JSON.stringify(current.filters ?? []) === JSON.stringify(filters)) &&
        (method === 'sql'
          ? (current.sql ?? DEFAULT_ANALYSIS_SQL) === sql
          : (current.analysisType ?? 'basic') === analysisType &&
            (current.dimension ?? '') === dimension &&
            (current.groupBy ?? '') === groupBy &&
            JSON.stringify(current.aggregations ?? []) === JSON.stringify(aggregations) &&
            (analysisType !== 'outlier' ||
              JSON.stringify(getOutlierSettings(current.outlierSettings)) ===
                JSON.stringify(outlierSettings)) &&
            JSON.stringify(current.columns ?? []) === JSON.stringify(columns))
      );
    };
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
          className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border">
            <div aria-label="분석 보기" className="flex min-w-0 flex-1 gap-5 overflow-x-auto">
              {[
                ['source', '분석 대상 데이터'],
                ['settings', '분석 설정'],
                ['result', '분석 결과'],
                ['history', '작업 이력'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() => update({ tab: value })}
                  disabled={!selected && value !== 'source'}
                  className={`shrink-0 cursor-pointer border-b-2 pb-3 text-xs font-medium sm:text-sm ${tab === value ? 'border-primary text-primary' : 'border-surface text-muted hover:text-primary'} disabled:cursor-not-allowed disabled:text-disabled`}
                >
                  {label}
                </button>
              ))}
            </div>
            <MissionAiAssistantButton />
          </div>
          {tables.loading ? (
            <MissionSourceData
              datasetName="분석"
              dataLabel="분석 대상 데이터"
              source={{ loading: true }}
            />
          ) : !selected ? (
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
                missionId={mission.id}
                targets={targets}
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
                update({ analysisType: type, columns: [], dimension: '', activeRunId: null })
              }
              onDimension={next => update({ dimension: next, activeRunId: null })}
              onMethod={analysisMethod => update({ analysisMethod, activeRunId: null })}
              onSql={next => update({ sql: next, activeRunId: null })}
              onColumns={next => update({ columns: next, activeRunId: null })}
              disabled={readOnly || busy}
            />
          ) : tab === 'result' ? (
            <MissionAnalysisResults run={currentRun} />
          ) : (
            <MissionAnalysisHistory
              history={history}
              targets={targets}
              disabled={readOnly || busy}
              onLoad={run => {
                const target = targets.find(item => item.id === run.targetId);
                if (!target) return;
                const dataChanged = target.fingerprint !== run.fingerprint;
                if (dataChanged)
                  toast.info(
                    '이전 실행 이후 데이터가 변경되었습니다. 현재 데이터에 이전 분석 조건을 적용합니다.'
                  );
                analysisState.updateWorkspace(key, {
                  selection: { id: target.id, fingerprint: target.fingerprint },
                  columns: run.columns ?? [],
                  analysisMethod: run.method ?? 'basic',
                  analysisType: run.analysisType ?? 'basic',
                  dimension: run.dimension ?? '',
                  filters: run.method === 'sql' ? filters : structuredClone(run.filters ?? []),
                  groupBy: run.groupBy ?? '',
                  aggregations: structuredClone(run.aggregations ?? []),
                  outlierSettings: getOutlierSettings(run.outlierSettings),
                  sql: run.sql ?? DEFAULT_ANALYSIS_SQL,
                  activeRunId: dataChanged || run.status === 'error' ? null : run.id,
                  tab: 'settings',
                });
                setError('');
              }}
            />
          )}
          <footer className="mt-4 flex shrink-0 items-center justify-end gap-3 border-t border-border pt-4">
            {(error || (tab === 'settings' && conditionsError)) && (
              <p
                role="alert"
                className="mr-auto max-h-20 min-w-0 overflow-y-auto text-xs wrap-anywhere text-primary"
              >
                {error || conditionsError}
              </p>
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
                onClick={() => update({ tab: 'settings' })}
                className={primaryButtonClass}
              >
                분석 설정
              </button>
            )}
          </footer>
        </section>
      </MissionAssistantWorkspace>
      <StudentMissionActionBar
        missionId={mission.id}
        current="analysis"
        previous="linkageSettings"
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
