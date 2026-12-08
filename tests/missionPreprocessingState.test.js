import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMissionDatasetKey,
  runMissionProfiling,
} from '../src/pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/profiling/missionReviewScope.js';
import {
  getDatasetProgress,
  getMissionPracticeState,
} from '../src/pages/student/missions/shared/missionProgress.js';
import {
  getPreprocessingSourceId,
  getCurrentPreprocessingSession,
  togglePreprocessingOperation,
  resetPreprocessingOperations,
} from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const store = () => useStudentMissionStore.getState();
const columns = ['지역', '인구'];
const rows = [
  ['A', 10],
  ['B', 11],
  ['C', 12],
  ['D', 13],
];
const source = { versionId: 'v1', fileAssetId: 'file1', columns };
const dataset = {
  id: 'population',
  currentVersionId: 'v1',
  versions: [{ ...source, id: 'v1', rowCount: rows.length }],
};
const decision = {
  sensitivity: 'public',
  allowedUses: ['aggregateAnalysis'],
  rationale: '공개 통계 자료',
};
function setup(student) {
  const key = getMissionDatasetKey(student, 'mission', dataset.id);
  const run = {
    ...runMissionProfiling(dataset, columns, ['missing'], [columns, ...rows]),
    id: `${student}-run1`,
  };
  store().selectDataset(student, 'mission', dataset.id);
  store().saveProfilingRun(key, run);
  store().addQualityIssue(key, {
    id: `${student}-issue`,
    runId: run.id,
    versionId: 'v1',
    ...getAnalysisReviewTarget(run),
    judgment: 'none',
    notes: '검토 완료',
  });
  assert.equal(store().completeProfilingReview(key, run.id), true);
  columns.forEach(column =>
    store().saveGovernanceClassification(key, { ...source, column, value: 'general' })
  );
  store().saveGovernanceDecision(key, { ...source, decision });
  assert.equal(store().completeGovernanceReview(key, source), true);
  const sourceId = getPreprocessingSourceId(dataset, key, store());
  const operations = [{ kind: 'role', column: '지역', role: 'dimension' }];
  store().savePreprocessingSession(key, { sourceId, operations, completed: true });
  return {
    key,
    sourceId,
    operations,
    run,
    progress: () => getDatasetProgress(dataset, student, 'mission', store()).completedSteps,
  };
}

test('editing is persisted globally, lowers progress immediately and cancellation restores the registered result', async () => {
  const { key, sourceId, operations, progress } = setup('editing-student');
  assert.equal(progress(), 3);
  assert.equal(store().beginPreprocessingEdit(key, sourceId), true);
  assert.equal(progress(), 2);
  store().savePreprocessingSession(key, {
    sourceId,
    operations: [...operations, { kind: 'role', column: '인구', role: 'measure' }],
    completed: false,
  });
  store().updatePreprocessingEditor(key, {
    index: 0,
    settings: { ...operations[0], role: 'identifier' },
  });
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ preprocessingSessions: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(store().preprocessingSessions[key].editing, true);
  assert.equal(store().preprocessingSessions[key].editor.settings.role, 'identifier');
  assert.equal(progress(), 2);
  store().cancelPreprocessingEdit(key);
  assert.deepEqual(store().preprocessingSessions[key].operations, operations);
  assert.equal(store().preprocessingSessions[key].editor, null);
  assert.equal(progress(), 3);
  store().beginPreprocessingEdit(key, sourceId);
  store().savePreprocessingSession(key, { sourceId, operations: [], completed: true });
  assert.equal(store().preprocessingSessions[key].editing, false);
  assert.equal(progress(), 3);
});

test('identical reruns preserve preprocessing and completion; changed evidence invalidates it', () => {
  const { key, sourceId, operations, run, progress } = setup('rerun-student');
  store().saveProfilingRun(key, { ...run, id: 'same-result-new-id' });
  assert.equal(store().profilingReviews[key].runId, 'same-result-new-id');
  assert.equal(getPreprocessingSourceId(dataset, key, store()), sourceId);
  assert.deepEqual(getCurrentPreprocessingSession(dataset, key, store()).operations, operations);
  assert.equal(progress(), 3);
  const changed = {
    ...runMissionProfiling(dataset, columns, ['missing', 'unique'], [columns, ...rows]),
    id: 'changed-evidence',
  };
  store().saveProfilingRun(key, changed);
  assert.equal(getCurrentPreprocessingSession(dataset, key, store()), null);
  assert.equal(progress(), 0);
});

test('old execution-based sessions are rebased on an equivalent rerun while preserving edits', () => {
  const { key, sourceId, operations, run, progress } = setup('legacy-student');
  const signature = JSON.parse(sourceId);
  signature[3] = run.id;
  const legacy = JSON.stringify(signature);
  store().savePreprocessingSession(key, { sourceId: legacy, operations, completed: true });
  store().beginPreprocessingEdit(key, legacy);
  store().saveProfilingRun(key, { ...run, id: 'legacy-new-run' });
  assert.equal(store().preprocessingSessions[key].sourceId, sourceId);
  assert.equal(store().preprocessingSessions[key].editing, true);
  assert.equal(progress(), 2);
  store().cancelPreprocessingEdit(key);
  assert.equal(progress(), 3);
});

test('governance registration appends immutable before/after snapshots; drafts and cancellation add no entries', async () => {
  const { key } = setup('history-student');
  const first = structuredClone(store().governanceDecisionHistory[key][0]);
  assert.equal(store().governanceDecisionHistory[key].length, 1);
  assert.equal(first.actorId, 'history-student');
  assert.ok(first.savedAt);
  assert.equal(store().beginGovernanceReviewEdit(key, source), true);
  store().saveGovernanceDecision(key, {
    ...source,
    decision: { ...decision, sensitivity: 'restricted', rationale: '기관 내부에서만 활용' },
  });
  assert.equal(store().governanceDecisionHistory[key].length, 1);
  assert.equal(store().completeGovernanceReview(key, source), true);
  const history = store().governanceDecisionHistory[key];
  assert.equal(history.length, 2);
  assert.deepEqual(history[0], first);
  assert.deepEqual(history[1].before, first.after);
  assert.equal(history[1].after.decision.sensitivity, 'restricted');
  store().completeGovernanceReview(key, source);
  assert.equal(store().governanceDecisionHistory[key].length, 2);
  store().beginGovernanceReviewEdit(key, source);
  store().saveGovernanceDecision(key, { ...source, decision });
  store().cancelGovernanceReviewEdit(key, source);
  assert.equal(store().governanceDecisionHistory[key].length, 2);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ governanceDecisionHistory: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.deepEqual(store().governanceDecisionHistory[key], history);
});

test('undo and redo state survives reload, save and cancellation', async () => {
  const { key, sourceId, operations, progress } = setup('undo-redo-student');
  store().beginPreprocessingEdit(key, sourceId);
  const undone = togglePreprocessingOperation(columns, rows, operations, 0);
  store().savePreprocessingSession(key, {
    sourceId,
    operations: undone.operations,
    completed: false,
  });
  assert.equal(progress(), 2);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ preprocessingSessions: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(store().preprocessingSessions[key].operations[0].reverted, true);
  store().cancelPreprocessingEdit(key);
  assert.deepEqual(store().preprocessingSessions[key].operations, operations);
  assert.equal(progress(), 3);
  store().beginPreprocessingEdit(key, sourceId);
  store().savePreprocessingSession(key, {
    sourceId,
    operations: undone.operations,
    completed: true,
  });
  assert.equal(progress(), 3);
  store().beginPreprocessingEdit(key, sourceId);
  const redone = togglePreprocessingOperation(
    columns,
    rows,
    store().preprocessingSessions[key].operations,
    0
  );
  store().savePreprocessingSession(key, {
    sourceId,
    operations: redone.operations,
    completed: true,
  });
  assert.equal(store().preprocessingSessions[key].operations[0].reverted, false);
  assert.equal(progress(), 3);
});

test('reset history persists, can be undone after saving, and cancellation restores the registered state', async () => {
  const { key, sourceId, operations, progress } = setup('reset-student');
  store().beginPreprocessingEdit(key, sourceId);
  const reset = resetPreprocessingOperations(columns, rows, operations);
  store().savePreprocessingSession(key, {
    sourceId,
    operations: reset.operations,
    completed: false,
  });
  assert.equal(progress(), 2);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ preprocessingSessions: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(store().preprocessingSessions[key].operations.length, 2);
  assert.equal(store().preprocessingSessions[key].operations[1].kind, 'reset');
  store().cancelPreprocessingEdit(key);
  assert.deepEqual(store().preprocessingSessions[key].operations, operations);
  assert.equal(progress(), 3);
  store().beginPreprocessingEdit(key, sourceId);
  store().savePreprocessingSession(key, {
    sourceId,
    operations: reset.operations,
    completed: true,
  });
  store().beginPreprocessingEdit(key, sourceId);
  const undone = togglePreprocessingOperation(
    columns,
    rows,
    store().preprocessingSessions[key].operations,
    1
  );
  assert.equal(undone.result.roles.지역, 'dimension');
  assert.equal(undone.result.history.length, 2);
});

test('preprocessing completes step three and unlocks only the separate linkage stage', () => {
  const student = 'separate-stages-student';
  const { key, sourceId } = setup(student);
  const progress = () => getDatasetProgress(dataset, student, 'mission', store());
  const resume = () =>
    getMissionPracticeState({ id: 'mission', status: 'inProgress' }, student, [dataset], store())
      .resumeDestination;
  assert.equal(progress().completedSteps, 3);
  assert.equal(progress().totalSteps, 3);
  assert.equal(progress().nextStep, null);
  assert.equal(resume(), 'linkage');
  store().beginPreprocessingEdit(key, sourceId);
  assert.equal(progress().completedSteps, 2);
  assert.equal(progress().nextStep, '데이터 전처리');
  assert.equal(resume(), 'preprocessing');
  store().cancelPreprocessingEdit(key);
  assert.equal(progress().completedSteps, 3);
  assert.equal(resume(), 'linkage');
});

test('previous-source conditions survive reuse, cancellation and reload without inheriting completion', async () => {
  const { key, sourceId, operations } = setup('condition-archive-student');
  const nextSourceId = JSON.stringify(['v2', 'file2', columns]);
  store().savePreprocessingSession(key, {
    sourceId: nextSourceId,
    operations: [],
    completed: false,
  });
  assert.deepEqual(store().preprocessingConditionHistory[key][0].operations, operations);
  assert.equal(store().preprocessingConditionHistory[key][0].sourceId, sourceId);
  store().savePreprocessingSession(key, {
    sourceId: nextSourceId,
    operations,
    completed: false,
    archivePrevious: true,
  });
  assert.equal(store().preprocessingSessions[key].completed, false);
  assert.equal(store().preprocessingSessions[key].registered, null);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ preprocessingConditionHistory: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.deepEqual(store().preprocessingConditionHistory[key][0].operations, operations);
});
