import {
  getCurrentPreprocessingSession,
  getPreprocessingSourceId,
} from './missionPreprocessing.js';
import { getCurrentGovernanceReview, isGovernanceReviewComplete } from './missionGovernance.js';
import { getProfilingCompletion } from './missionReviewState.js';
import { getMissionDatasetKey } from './missionProfiling.js';

export const getMissionLinkageKey = (studentId, missionId) =>
  JSON.stringify([studentId, missionId]);
export const getLinkageSourceSignature = inputs =>
  JSON.stringify(
    inputs
      .map(input => [input.id, input.fingerprint])
      .sort(([left], [right]) => left.localeCompare(right))
  );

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

export function getCurrentLinkageRun(state, key, sourceId) {
  const workspace = state.linkageWorkspaces?.[key];
  const run = state.linkageRuns?.[key]?.find(item => item.id === workspace?.activeRunId);
  return run?.status === 'success' &&
    run.sourceId === sourceId &&
    workspace.sourceId === sourceId &&
    getLinkageConfigSignature(workspace.config) === getLinkageConfigSignature(run.config)
    ? run
    : null;
}

export function getMissionLinkageCompletion(datasets, studentId, missionId, state) {
  const saved = state.linkageSelections?.[studentId]?.[missionId] ?? {};
  const inputs = datasets.flatMap(dataset => {
    if (!dataset.active || !saved[dataset.id]) return [];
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
  if (inputs.length < 2) return null;
  return getCurrentLinkageRun(
    state,
    getMissionLinkageKey(studentId, missionId),
    getLinkageSourceSignature(inputs)
  );
}
