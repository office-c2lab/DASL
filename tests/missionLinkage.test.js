import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLinkageDatasetReadiness,
  getMissionLinkageSelection,
} from '../src/pages/student/missions/missionLinkage.js';
import {
  getMissionDatasetKey,
  runMissionProfiling,
} from '../src/pages/student/missions/missionProfiling.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/missionReviewScope.js';
import { getPreprocessingSourceId } from '../src/pages/student/missions/missionPreprocessing.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const state = () => useStudentMissionStore.getState();
const missionId = 'public-facilities';
const columns = ['지역', '인구', '비고'];
const rows = [
  ['A', 10, ''],
  ['B', 11, '정상'],
  ['C', 12, '정상'],
  ['D', 13, '정상'],
];
const makeDataset = id => ({
  id,
  active: true,
  currentVersionId: 'v1',
  versions: [{ id: 'v1', fileAssetId: `${id}-file`, columns, rowCount: rows.length }],
});
const datasets = ['population', 'facilities', 'districts'].map(makeDataset);
function prepare(studentId, dataset, mission = missionId) {
  const key = getMissionDatasetKey(studentId, mission, dataset.id);
  const source = { versionId: 'v1', fileAssetId: `${dataset.id}-file`, columns };
  const result = {
    ...runMissionProfiling(dataset, columns, ['missing'], [columns, ...rows]),
    id: `${studentId}-${dataset.id}-run`,
  };
  state().saveProfilingRun(key, result);
  state().addQualityIssue(key, {
    id: `${studentId}-${dataset.id}-quality`,
    runId: result.id,
    versionId: 'v1',
    ...getAnalysisReviewTarget(result),
    judgment: 'none',
    notes: '품질 검토 완료',
  });
  assert.equal(state().completeProfilingReview(key, result.id), true);
  columns.forEach(column =>
    state().saveGovernanceClassification(key, { ...source, column, value: 'general' })
  );
  state().saveGovernanceDecision(key, {
    ...source,
    decision: {
      sensitivity: 'public',
      allowedUses: ['aggregateLinkage'],
      rationale: '공개 집계 자료를 지역 기준으로 연계합니다.',
    },
  });
  assert.equal(state().completeGovernanceReview(key, source), true);
  const sourceId = getPreprocessingSourceId(dataset, key, state());
  state().savePreprocessingSession(key, {
    sourceId,
    operations: [{ kind: 'role', column: '지역', role: 'dimension' }],
    completed: true,
  });
  return { key, sourceId, result };
}
const selection = student => getMissionLinkageSelection(datasets, student, missionId, state());

test('only currently completed datasets may be selected and two are required for linkage settings', () => {
  const student = 'linkage-eligibility';
  assert.equal(state().selectLinkageDataset(student, missionId, datasets[0], true), false);
  prepare(student, datasets[0]);
  assert.equal(state().selectLinkageDataset(student, missionId, datasets[0], true), true);
  assert.equal(selection(student).selected.length, 1);
  assert.equal(selection(student).canConfigure, false);
  prepare(student, datasets[1]);
  assert.equal(state().selectLinkageDataset(student, missionId, datasets[1], true), true);
  assert.equal(selection(student).canConfigure, true);
  assert.equal(selection(student).entries[2].allowed, false);
  assert.equal(state().selectLinkageDataset(student, missionId, datasets[2], true), false);
  state().selectLinkageDataset(student, missionId, datasets[0], false);
  assert.equal(selection(student).canConfigure, false);
});

test('linkage selection is independent of the primary practice dataset and isolated per student and mission', () => {
  const student = 'linkage-isolation';
  prepare(student, datasets[0]);
  prepare(student, datasets[1]);
  state().selectDataset(student, missionId, datasets[0].id);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  state().selectLinkageDataset(student, missionId, datasets[1], true);
  assert.equal(state().datasetSelections[student][missionId], datasets[0].id);
  assert.deepEqual(
    selection(student).selected.map(dataset => dataset.id),
    ['population', 'facilities']
  );
  assert.equal(selection('different-student').selected.length, 0);
  assert.equal(
    getMissionLinkageSelection(datasets, student, 'chuncheon-population', state()).selected.length,
    0
  );
  const outside = makeDataset('not-assigned');
  prepare(student, outside);
  assert.equal(state().selectLinkageDataset(student, missionId, outside, true), false);
});

test('editing or changing a selected preprocessing result blocks linkage until a current result is reselected', () => {
  const student = 'linkage-stale';
  const first = prepare(student, datasets[0]);
  prepare(student, datasets[1]);
  datasets
    .slice(0, 2)
    .forEach(dataset => state().selectLinkageDataset(student, missionId, dataset, true));
  state().beginPreprocessingEdit(first.key, first.sourceId);
  assert.equal(selection(student).canConfigure, false);
  assert.match(selection(student).entries[0].reason, /수정 중/);
  state().cancelPreprocessingEdit(first.key);
  assert.equal(selection(student).canConfigure, true);
  state().beginPreprocessingEdit(first.key, first.sourceId);
  state().savePreprocessingSession(first.key, {
    sourceId: first.sourceId,
    operations: [{ kind: 'role', column: '인구', role: 'measure' }],
    completed: true,
  });
  assert.equal(selection(student).entries[0].allowed, true);
  assert.equal(selection(student).entries[0].selected, false);
  assert.equal(selection(student).canConfigure, false);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  assert.equal(selection(student).canConfigure, true);
});

test('equivalent profiling reruns preserve valid selection, while source changes and disabled datasets invalidate it', () => {
  const student = 'linkage-rerun';
  const prepared = prepare(student, datasets[0]);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  state().saveProfilingRun(prepared.key, { ...prepared.result, id: 'equivalent-linkage-rerun' });
  assert.equal(selection(student).entries[0].selected, true);
  assert.equal(
    getLinkageDatasetReadiness({ ...datasets[0], active: false }, student, missionId, state())
      .allowed,
    false
  );
  const nextVersion = {
    ...datasets[0],
    currentVersionId: 'v2',
    versions: [{ ...datasets[0].versions[0], id: 'v2' }],
  };
  assert.equal(getLinkageDatasetReadiness(nextVersion, student, missionId, state()).allowed, false);
});

test('selection persists across reload and submitted missions cannot modify it', async () => {
  const student = 'linkage-persist';
  prepare(student, datasets[0]);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ linkageSelections: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(selection(student).selected.length, 1);
  prepare(student, datasets[0], 'welfare-demand');
  assert.equal(state().selectLinkageDataset(student, 'welfare-demand', datasets[0], true), false);
});
