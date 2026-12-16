import { getAnalysisDatasetReadiness } from './analysisDatasetReadiness.js';
import { getAnalysisNumericColumns, getAnalysisResultTable } from './missionAnalysisResultData.js';
import { analysisGroupColumns } from './missionAnalysisConditions.js';
import { getSelectedMissionDataset } from '../dataset/studentMissionDatasetData.js';

export function normalizeAnalysisWorkspace(workspace) {
  if (!workspace) return workspace;
  const result = Object.fromEntries(
    Object.entries(workspace).filter(([key]) => !['sql', 'outlierSettings'].includes(key))
  );
  return workspace.analysisMethod === 'sql' ||
    ['correlation', 'outlier', 'regional'].includes(workspace.analysisType)
    ? {
        ...result,
        analysisMethod: 'basic',
        analysisType: 'basic',
        columns: [],
        filters: [],
        groupBy: [],
        aggregations: [],
        dimension: '',
        activeRunId: null,
        viewedRunId: null,
        tab: 'settings',
      }
    : ['trend', 'regional'].includes(workspace.analysisType) &&
        analysisGroupColumns(workspace.groupBy).length
      ? { ...result, groupBy: [], activeRunId: null, viewedRunId: null, tab: 'settings' }
      : result;
}

export function analysisWorkspaceMatchesRun(workspace, run) {
  if (
    !workspace ||
    !run ||
    workspace.selection?.id !== run.targetId ||
    workspace.selection.fingerprint !== run.fingerprint
  )
    return false;
  const method = workspace.analysisMethod ?? 'basic';
  if (method !== 'basic' || (run.method ?? 'basic') !== 'basic') return false;
  const type = workspace.analysisType ?? 'basic';
  if (['correlation', 'outlier', 'regional'].includes(type)) return false;
  if (['trend', 'regional'].includes(type) && analysisGroupColumns(workspace.groupBy).length)
    return false;
  return (
    type === (run.analysisType ?? 'basic') &&
    (workspace.dimension ?? '') === (run.dimension ?? '') &&
    JSON.stringify(analysisGroupColumns(workspace.groupBy)) ===
      JSON.stringify(analysisGroupColumns(run.groupBy)) &&
    JSON.stringify(workspace.columns ?? []) === JSON.stringify(run.columns ?? []) &&
    JSON.stringify(workspace.aggregations ?? []) === JSON.stringify(run.aggregations ?? []) &&
    JSON.stringify(workspace.filters ?? []) === JSON.stringify(run.filters ?? [])
  );
}
// Draft settings may differ from the last execution without changing its displayed result.
export function getActiveAnalysisRun({ history = [], workspace, target }) {
  if (!target) return null;
  return (
    history.find(
      run =>
        run.id === workspace?.activeRunId &&
        run.targetId === target.id &&
        run.fingerprint === target.fingerprint &&
        run.status !== 'error' &&
        run.result
    ) ?? null
  );
}

export function createAnalysisSourceSnapshot(target, datasets) {
  const dataset = datasets.find(item => item.id === (target.datasetId ?? target.source.id));
  const version = dataset?.versions.find(
    item => item.id === (target.source.versionId ?? dataset.currentVersionId)
  );
  return structuredClone({
    datasetId: dataset?.id ?? target.datasetId ?? target.source.id ?? null,
    datasetName: target.name,
    targetKind: target.kind,
    origin: dataset?.origin ?? 'provided',
    versionId: target.source.versionId ?? version?.id ?? null,
    versionLabel: version?.version ?? (version?.number ? String(version.number) : null),
    versionNumber: version?.number ?? null,
    fileAssetId: target.source.fileAssetId ?? version?.fileAssetId ?? null,
    fileName: version?.fileName ?? null,
    fingerprint: target.fingerprint,
    preparedRowCount: target.source.rows.length,
    columns: [...target.source.columns],
    preprocessingOperations: target.source.preprocessingOperations ?? [],
  });
}
export function analysisVersionLabel(snapshot) {
  return snapshot?.versionLabel
    ? `v${String(snapshot.versionLabel).replace(/^v/i, '')}`
    : snapshot?.versionId
      ? `버전 ${snapshot.versionId}`
      : '버전 정보 없음 · 이전 기록';
}
export function getAnalysisRunReadiness(run) {
  if (run?.status !== 'success' || !run.result)
    return { allowed: false, reason: '분석을 실행한 후 결과를 확인해 주세요.' };
  if (!run.sourceSnapshot?.versionId || run.sourceSnapshot.fingerprint !== run.fingerprint)
    return { allowed: false, reason: '원본 정보를 확인할 수 없는 이전 결과는 다시 실행해 주세요.' };
  if (run.analysisType === 'outlier' && run.result.validCount > 0)
    return { allowed: true, reason: '' };
  const table = getAnalysisResultTable(run);
  if (!table.rows.length)
    return {
      allowed: false,
      reason: '결과 데이터가 없습니다. 분석 조건을 조정해 다시 실행해 주세요.',
    };
  if (!getAnalysisNumericColumns(table).length)
    return { allowed: false, reason: '시각화에 사용할 수 있는 수치형 결과가 없습니다.' };
  return { allowed: true, reason: '' };
}
export function getMissionAnalysisCompletion(
  datasets,
  studentId,
  missionId,
  missionState,
  analysisState
) {
  const key = JSON.stringify([studentId, missionId]);
  const saved = analysisState.completions?.[key];
  const workspace = analysisState.workspaces?.[key];
  const run = analysisState.runs?.[key]?.find(item => item.id === saved?.runId);
  if (
    !run ||
    workspace?.activeRunId !== run.id ||
    !analysisWorkspaceMatchesRun(workspace, run) ||
    !getAnalysisRunReadiness(run).allowed
  )
    return null;
  const dataset = getSelectedMissionDataset(datasets, studentId, missionId, missionState);
  if (!dataset || dataset.id !== run.sourceSnapshot?.datasetId) return null;
  const readiness = getAnalysisDatasetReadiness(dataset, studentId, missionId, missionState);
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const fingerprint = readiness.allowed ? readiness.fingerprint : null;
  return fingerprint === run.fingerprint && version?.id === run.sourceSnapshot.versionId
    ? { ...run, completedAt: saved.completedAt }
    : null;
}
