import { getLinkageResultReadiness } from './missionLinkageQuality.js';
import {
  getCurrentPreprocessingSession,
  getPreprocessingSourceId,
} from '../preprocessing/missionPreprocessing.js';
import {
  getCurrentGovernanceReview,
  isGovernanceReviewComplete,
} from '../governance/missionGovernance.js';
import { getProfilingCompletion } from '../profiling/missionReviewState.js';
import { getMissionDatasetKey } from '../profiling/missionProfiling.js';
import { LINKAGE_PRIVACY_VERSION } from './missionLinkagePrivacy.js';
import {
  getMissionLinkageDatasets,
  getProvidedLinkageReference,
} from './missionLinkageReferences.js';
import { getLinkageDatasetReadiness } from './missionLinkage.js';

export const getMissionLinkageKey = (studentId, missionId) =>
  JSON.stringify([studentId, missionId]);
export const getLinkageSourceSignature = inputs =>
  JSON.stringify(
    inputs
      .map(input => [input.id, input.fingerprint])
      .sort(([left], [right]) => left.localeCompare(right))
  );

export function replaceLinkageTargetConfig(config, previousId, nextId) {
  if (
    !config ||
    previousId === config.baseDatasetId ||
    !config.datasetIds.includes(previousId) ||
    config.datasetIds.includes(nextId)
  )
    return null;
  const aggregations = { ...config.aggregations };
  delete aggregations[previousId];
  aggregations[nextId] = [
    { id: `${nextId}-metric-1`, column: '', fn: '', alias: '', aliasEdited: false },
  ];
  return {
    ...config,
    datasetIds: config.datasetIds.map(id => (id === previousId ? nextId : id)),
    keys: config.keys.map(key => {
      const targets = { ...key.targets };
      delete targets[previousId];
      return { ...key, targets: { ...targets, [nextId]: '' } };
    }),
    aggregations,
  };
}

export function getLinkageConfigSignature(config) {
  if (!config) return '';
  return JSON.stringify({
    datasetIds: [...(config.datasetIds ?? [])].sort(),
    baseDatasetId: config.baseDatasetId,
    joinType: config.joinType,
    keys: (config.keys ?? []).map(key => ({
      baseColumn: key.baseColumn,
      targets: Object.entries(key.targets ?? {}).sort(([left], [right]) =>
        left.localeCompare(right)
      ),
    })),
    aggregations: Object.entries(config.aggregations ?? {})
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, metrics]) => [
        id,
        metrics.map(metric => ({
          column: metric.column,
          fn: metric.fn,
          alias: metric.alias?.trim(),
        })),
      ]),
  });
}

export function getLatestLinkageRunId(state, key) {
  const workspace = state.linkageWorkspaces?.[key];
  if (workspace && Object.hasOwn(workspace, 'latestRunId')) return workspace.latestRunId;
  // Older cancelled edits may have newer history entries than the restored result.
  if (
    workspace?.confirmedRunId === workspace?.activeRunId &&
    !workspace?.editing &&
    workspace?.activeRunId
  )
    return workspace.activeRunId;
  return state.linkageRuns?.[key]?.at(-1)?.id;
}

export function getCurrentLinkageRun(state, key, sourceId) {
  const workspace = state.linkageWorkspaces?.[key];
  const history = state.linkageRuns?.[key] ?? [];
  const run = history.find(item => item.id === workspace?.activeRunId);
  const latestId = getLatestLinkageRunId(state, key);
  return run?.status === 'success' &&
    run.id === latestId &&
    Array.isArray(run.result?.rows) &&
    Array.isArray(run.result?.columns) &&
    run.result?.privacyVersion === LINKAGE_PRIVACY_VERSION &&
    run.sourceId === sourceId &&
    workspace.sourceId === sourceId &&
    getLinkageConfigSignature(workspace.config) === getLinkageConfigSignature(run.config)
    ? run
    : null;
}

export function getConfirmedLinkageRun(state, key, sourceId) {
  const workspace = state.linkageWorkspaces?.[key];
  const run = getCurrentLinkageRun(state, key, sourceId);
  return run &&
    getLinkageResultReadiness(run.result, run.config).canComplete &&
    !workspace.editing &&
    workspace.confirmedRunId === run.id
    ? run
    : null;
}

export function getCurrentLinkageSkip(state, key, sourceId) {
  const workspace = state.linkageWorkspaces?.[key];
  const skip = workspace?.skipped;
  return skip &&
    workspace.sourceId === sourceId &&
    skip.sourceId === sourceId &&
    workspace.config?.datasetIds?.length === 1 &&
    workspace.config.datasetIds[0] === skip.datasetId &&
    getLinkageSourceSignature([{ id: skip.datasetId, fingerprint: skip.fingerprint }]) === sourceId
    ? skip
    : null;
}

export function getLinkageSourceChanges(run, inputs) {
  return inputs.flatMap(input => {
    const previous = run.sources.find(source => source.id === input.id);
    if (!previous) return [`${input.name}: 새로 선택한 데이터셋`];
    if (previous.versionId !== input.versionId || previous.fileAssetId !== input.fileAssetId)
      return [`${input.name}: 데이터 버전 또는 원본 파일 변경`];
    return previous.fingerprint !== input.fingerprint
      ? [`${input.name}: 전처리 또는 검토 결과 변경`]
      : [];
  });
}

export function getMissionLinkageCompletion(datasets, studentId, missionId, state) {
  const saved = state.linkageSelections?.[studentId]?.[missionId] ?? {};
  const inputs = getMissionLinkageDatasets(datasets, missionId).flatMap(dataset => {
    if (!dataset.active || !saved[dataset.id]) return [];
    if (getProvidedLinkageReference(dataset, missionId)) {
      const { fingerprint } = getLinkageDatasetReadiness(dataset, studentId, missionId, state);
      return saved[dataset.id] === fingerprint ? [{ id: dataset.id, fingerprint }] : [];
    }
    const key = getMissionDatasetKey(studentId, missionId, dataset.id);
    const session = getCurrentPreprocessingSession(dataset, key, state);
    const profiling = getProfilingCompletion({
      dataset,
      result: state.profilingRuns?.[key],
      completed: state.profilingReviews?.[key],
      conditions: state.profilingDrafts?.[key],
      issues: state.qualityIssues?.[key],
      activeDraft: state.qualityReviewDrafts?.[key],
      draftBank: state.qualityReviewDraftBank?.[key],
    });
    if (
      !profiling.complete ||
      !isGovernanceReviewComplete(
        getCurrentGovernanceReview(dataset, state.governanceReviews?.[key])
      ) ||
      !session?.completed ||
      session.editing
    )
      return [];
    const fingerprint = JSON.stringify([
      getPreprocessingSourceId(dataset, key, state),
      session.operations,
    ]);
    return saved[dataset.id] === fingerprint ? [{ id: dataset.id, fingerprint }] : [];
  });
  if (
    !inputs.length ||
    !inputs.some(input =>
      datasets.some(dataset => dataset.id === input.id && dataset.origin !== 'linkage-reference')
    )
  )
    return null;
  const key = getMissionLinkageKey(studentId, missionId);
  const sourceId = getLinkageSourceSignature(inputs);
  return (
    getCurrentLinkageSkip(state, key, sourceId) || getConfirmedLinkageRun(state, key, sourceId)
  );
}
