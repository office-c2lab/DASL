import {
  createLinkageConfig,
  runMissionLinkage,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import {
  getMissionLinkageKey,
  getLinkageSourceSignature,
  getCurrentLinkageRun,
  getMissionLinkageCompletion,
  replaceLinkageTargetConfig,
  getCurrentLinkageSkip,
} from '../src/pages/student/missions/linkage/missionLinkageState.js';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { getMissionPracticeState } from '../src/pages/student/missions/shared/missionProgress.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLinkageDatasetReadiness,
  getMissionLinkageSelection,
  getMissionLinkageEntryAccess,
} from '../src/pages/student/missions/linkage/missionLinkage.js';
import {
  getMissionDatasetKey,
  runMissionProfiling,
} from '../src/pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/profiling/missionReviewScope.js';
import { getPreprocessingSourceId } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  getMissionLinkageReferences,
  getMissionLinkageDatasets,
  getProvidedLinkageReference,
} from '../src/pages/student/missions/linkage/missionLinkageReferences.js';
import { loadDatasetTable } from '../src/services/loadDatasetTable.js';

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
].flatMap(row => Array.from({ length: 5 }, () => [...row]));
const makeDataset = id => ({
  id,
  active: true,
  currentVersionId: 'v1',
  versions: [{ id: 'v1', fileAssetId: `${id}-file`, columns, rowCount: rows.length }],
});
const datasets = ['population', 'facilities', 'districts'].map(makeDataset);
function prepare(studentId, dataset, mission = missionId, tableRows = rows) {
  const key = getMissionDatasetKey(studentId, mission, dataset.id);
  const source = { versionId: 'v1', fileAssetId: `${dataset.id}-file`, columns };
  const result = {
    ...runMissionProfiling(dataset, columns, ['missing'], [columns, ...tableRows]),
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

test('linkage requires two distinct datasets with current completed preprocessing', () => {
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

function completedLinkage(student) {
  const first = prepare(student, datasets[0]);
  prepare(student, datasets[1]);
  state().selectDataset(student, missionId, datasets[0].id);
  datasets
    .slice(0, 2)
    .forEach(dataset => state().selectLinkageDataset(student, missionId, dataset, true));
  const inputs = datasets.slice(0, 2).map(dataset => ({
    ...createPreprocessingTable(columns, rows),
    id: dataset.id,
    name: dataset.id,
    versionId: 'v1',
    fingerprint: getLinkageDatasetReadiness(dataset, student, missionId, state()).fingerprint,
  }));
  const config = createLinkageConfig(inputs);
  for (const input of inputs)
    config.aggregations[input.id] = [
      { column: '__rows__', fn: 'count', alias: `${input.id} 행 수` },
    ];
  const sourceId = getLinkageSourceSignature(inputs);
  const key = getMissionLinkageKey(student, missionId);
  state().saveLinkageDraft(key, sourceId, config);
  const run = {
    id: `${student}-linkage-run`,
    savedAt: '2026-12-07T01:00:00.000Z',
    sourceId,
    config,
    sources: inputs.map(({ id, name }) => ({ id, name })),
    result: runMissionLinkage(inputs, config),
    status: 'success',
    error: '',
  };
  assert.equal(state().saveLinkageRun(key, run), true);
  assert.equal(
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state())
      .completedSteps,
    3
  );
  assert.equal(state().completeLinkage(key, sourceId), true);
  return { key, run, inputs, first, config, sourceId };
}

test('execution awaits confirmation; editing invalidates progress and cancellation restores confirmed stage four', () => {
  const student = 'linkage-completion';
  const { key, run, first, config, sourceId } = completedLinkage(student);
  const progress = () =>
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state());
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, run.id);
  assert.equal(progress().completedSteps, 4);
  assert.equal(progress().resumeDestination, 'linkageSettings');
  state().setLinkageTab(key, 'history');
  assert.equal(progress().completedSteps, 4);
  assert.equal(state().beginLinkageEdit(key), true);
  state().saveLinkageDraft(key, sourceId, { ...config, joinType: 'left' });
  assert.equal(progress().completedSteps, 3);
  state().saveLinkageDraft(key, sourceId, config);
  assert.equal(progress().completedSteps, 3);
  assert.equal(state().cancelLinkageEdit(key), true);
  assert.equal(progress().completedSteps, 4);
  state().saveProfilingRun(first.key, { ...first.result, id: 'linkage-completion-equivalent' });
  assert.equal(progress().completedSteps, 4);
  state().beginPreprocessingEdit(first.key, first.sourceId);
  assert.equal(getMissionLinkageCompletion(datasets, student, missionId, state()), null);
  state().cancelPreprocessingEdit(first.key);
  assert.equal(progress().completedSteps, 4);
});

test('history appends immutable successful and failed runs and survives reload', async () => {
  const student = 'linkage-run-history';
  const { key, run, sourceId, config } = completedLinkage(student);
  const first = structuredClone(state().linkageRuns[key][0]);
  const failed = {
    ...run,
    id: 'failed-linkage-run',
    status: 'error',
    result: null,
    error: '조건 오류',
    config: { ...config, joinType: 'invalid' },
  };
  state().beginLinkageEdit(key);
  state().saveLinkageRun(key, failed);
  assert.equal(state().linkageRuns[key].length, 2);
  assert.equal(state().linkageWorkspaces[key].activeRunId, run.id);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId), null);
  assert.deepEqual(state().linkageRuns[key][0], first);
  state().saveLinkageRun(key, { ...run, id: 'rerun-linkage-success' });
  assert.equal(state().linkageRuns[key].length, 3);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, 'rerun-linkage-success');
  run.result.rows[0][1] = 99999;
  assert.deepEqual(state().linkageRuns[key][0], first);
  assert.equal(state().saveLinkageRun(key, { ...run, id: 'rerun-linkage-success' }), false);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ linkageRuns: {}, linkageWorkspaces: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(state().linkageRuns[key].length, 3);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, 'rerun-linkage-success');
});

test('rerunning while editing does not confirm and cancel restores the original run after reload', async () => {
  const student = 'linkage-confirmation-cancel';
  const { key, run, sourceId, config, inputs } = completedLinkage(student);
  const progress = () =>
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state())
      .completedSteps;
  state().saveLinkageDraft(key, sourceId, { ...config, joinType: 'left' });
  assert.equal(state().linkageWorkspaces[key].config.joinType, config.joinType);
  state().beginLinkageEdit(key);
  const nextConfig = { ...config, joinType: 'left' };
  state().saveLinkageRun(key, {
    ...run,
    id: 'editing-run',
    config: nextConfig,
    result: runMissionLinkage(inputs, nextConfig),
  });
  assert.equal(progress(), 3);
  assert.equal(state().linkageWorkspaces[key].confirmedRunId, run.id);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ linkageWorkspaces: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(state().linkageWorkspaces[key].editing, true);
  state().cancelLinkageEdit(key);
  assert.equal(state().linkageWorkspaces[key].activeRunId, run.id);
  assert.equal(state().linkageRuns[key].length, 2);
  assert.equal(progress(), 4);
  state().beginLinkageEdit(key);
  state().saveLinkageRun(key, { ...run, id: 'new-confirmed', config: nextConfig });
  assert.equal(state().completeLinkage(key, sourceId), true);
  assert.equal(state().linkageWorkspaces[key].confirmedRunId, 'new-confirmed');
  assert.equal(progress(), 4);
});

test('old results without disclosure protection cannot be confirmed', () => {
  const { key, run, sourceId } = completedLinkage('linkage-old-result');
  state().beginLinkageEdit(key);
  const legacy = structuredClone(run);
  legacy.id = 'legacy-run';
  delete legacy.result.privacyVersion;
  state().saveLinkageRun(key, legacy);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId), null);
  assert.equal(state().completeLinkage(key, sourceId), false);
});

test('new source selection starts editable settings without reusing the old active result', () => {
  const { key, run, sourceId, config } = completedLinkage('linkage-source-switch');
  const nextSourceId = `${sourceId}-new`;
  const nextConfig = {
    ...config,
    datasetIds: ['population'],
    aggregations: { population: config.aggregations.population },
  };
  state().saveLinkageDraft(key, nextSourceId, nextConfig);
  assert.equal(state().linkageWorkspaces[key].tab, 'settings');
  assert.equal(state().linkageWorkspaces[key].activeRunId, null);
  assert.equal(state().linkageWorkspaces[key].confirmedRunId, run.id);
  state().saveLinkageDraft(key, nextSourceId, { ...nextConfig, joinType: 'left' });
  assert.equal(state().linkageWorkspaces[key].config.joinType, 'left');
});

test('target replacement rejects duplicates, base replacement and unprepared or unassigned datasets', () => {
  const student = 'target-constraints';
  const { key } = completedLinkage(student);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'facilities', datasets[2]), false);
  state().beginLinkageEdit(key);
  const before = structuredClone(state().linkageWorkspaces[key]);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'facilities', datasets[0]), false);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'facilities', datasets[1]), false);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'facilities', datasets[2]), false);
  assert.equal(
    state().replaceLinkageTarget(student, missionId, 'facilities', makeDataset('outside-mission')),
    false
  );
  prepare(student, datasets[2]);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'population', datasets[2]), false);
  assert.deepEqual(state().linkageWorkspaces[key], before);
});

test('replacing a target preserves base conditions, clears only the new target and cancel restores the confirmed selection', async () => {
  const student = 'target-replacement';
  const { key, run, config } = completedLinkage(student);
  prepare(student, datasets[2]);
  state().beginLinkageEdit(key);
  assert.equal(state().replaceLinkageTarget(student, missionId, 'facilities', datasets[2]), true);
  const workspace = state().linkageWorkspaces[key];
  assert.deepEqual(workspace.config.datasetIds, ['population', 'districts']);
  assert.equal(workspace.config.baseDatasetId, 'population');
  assert.deepEqual(workspace.config.aggregations.population, config.aggregations.population);
  assert.equal(workspace.config.aggregations.facilities, undefined);
  assert.equal(workspace.config.aggregations.districts[0].column, '');
  assert.equal(workspace.config.keys[0].targets.facilities, undefined);
  assert.equal(workspace.config.keys[0].targets.districts, '');
  assert.equal(workspace.activeRunId, null);
  assert.equal(workspace.tab, 'settings');
  assert.equal(state().linkageRuns[key].length, 1);
  assert.deepEqual(
    selection(student).selected.map(item => item.id),
    ['population', 'districts']
  );
  assert.equal(state().completeLinkage(key, workspace.sourceId), false);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ linkageSelections: {}, linkageWorkspaces: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.deepEqual(
    selection(student).selected.map(item => item.id),
    ['population', 'districts']
  );
  state().cancelLinkageEdit(key);
  assert.deepEqual(
    selection(student).selected.map(item => item.id),
    ['population', 'facilities']
  );
  assert.equal(state().linkageWorkspaces[key].activeRunId, run.id);
  assert.equal(
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state())
      .completedSteps,
    4
  );
});

test('a target slot cannot reuse another target and other target conditions keep their positions', () => {
  const config = {
    baseDatasetId: 'a',
    datasetIds: ['a', 'b', 'c'],
    keys: [{ baseColumn: '그룹', targets: { b: '분류', c: '코드' } }],
    aggregations: { a: [{ alias: 'A' }], b: [{ alias: 'B' }], c: [{ alias: 'C' }] },
  };
  const original = structuredClone(config);
  assert.equal(replaceLinkageTargetConfig(config, 'b', 'c'), null);
  const next = replaceLinkageTargetConfig(config, 'b', 'd');
  assert.deepEqual(next.datasetIds, ['a', 'd', 'c']);
  assert.deepEqual(next.aggregations.c, config.aggregations.c);
  assert.equal(next.keys[0].targets.c, '코드');
  assert.equal(next.keys[0].targets.d, '');
  assert.deepEqual(config, original);
});

test('a failed latest run blocks saving even with the same conditions, including legacy drafts', () => {
  const student = 'latest-run-validity';
  const { key, run, sourceId, config } = completedLinkage(student);
  state().beginLinkageEdit(key);
  state().saveLinkageRun(key, {
    ...run,
    id: 'latest-failed',
    status: 'error',
    result: null,
    error: '실행 실패',
  });
  assert.equal(state().linkageWorkspaces[key].activeRunId, run.id);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId), null);
  assert.equal(state().completeLinkage(key, sourceId), false);
  const legacy = { ...state().linkageWorkspaces[key] };
  delete legacy.latestRunId;
  useStudentMissionStore.setState({
    linkageWorkspaces: { ...state().linkageWorkspaces, [key]: legacy },
  });
  state().saveLinkageDraft(key, sourceId, config);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId), null);
  state().cancelLinkageEdit(key);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, run.id);
  const restoredLegacy = { ...state().linkageWorkspaces[key] };
  delete restoredLegacy.latestRunId;
  useStudentMissionStore.setState({
    linkageWorkspaces: { ...state().linkageWorkspaces, [key]: restoredLegacy },
  });
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, run.id);
  state().beginLinkageEdit(key);
  state().saveLinkageRun(key, { ...run, id: 'new-valid-latest' });
  assert.equal(state().completeLinkage(key, sourceId), true);
});

test('empty latest results are blocked but fully suppressed results may complete', () => {
  const { key, run, sourceId } = completedLinkage('non-usable-results');
  state().beginLinkageEdit(key);
  state().saveLinkageRun(key, { ...run, id: 'zero-result', result: { ...run.result, rows: [] } });
  assert.equal(state().completeLinkage(key, sourceId), false);
  state().saveLinkageRun(key, {
    ...run,
    id: 'masked-result',
    result: {
      ...run.result,
      rows: run.result.rows.map(row =>
        row.map((value, index) => (index === 0 ? value : '표시 제한'))
      ),
    },
  });
  assert.equal(state().completeLinkage(key, sourceId), true);
  assert.equal(getCurrentLinkageRun(state(), key, sourceId).id, 'masked-result');
  assert.equal(state().linkageWorkspaces[key].confirmedRunId, 'masked-result');
});

test('single prepared dataset can skip linkage without running aggregates and resume after reload', async () => {
  const student = 'single-skip';
  prepare(student, datasets[0]);
  state().selectDataset(student, missionId, datasets[0].id);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  const input = {
    ...createPreprocessingTable(columns, rows),
    id: datasets[0].id,
    name: '인구',
    fingerprint: getLinkageDatasetReadiness(datasets[0], student, missionId, state()).fingerprint,
  };
  const sourceId = getLinkageSourceSignature([input]);
  const key = getMissionLinkageKey(student, missionId);
  state().saveLinkageDraft(key, sourceId, createLinkageConfig([input]));
  assert.equal(state().skipLinkage(key, datasets[0], { ...input, rows: [] }), false);
  assert.equal(state().skipLinkage(key, datasets[0], input), true);
  assert.equal(getCurrentLinkageSkip(state(), key, sourceId).status, 'skipped');
  assert.equal(state().linkageRuns[key], undefined);
  const progress = () =>
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state())
      .completedSteps;
  assert.equal(progress(), 4);
  const persisted = storage.get('dasl.studentMissionSelections');
  useStudentMissionStore.setState({ linkageWorkspaces: {} });
  storage.set('dasl.studentMissionSelections', persisted);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(progress(), 4);
  state().resumeSkippedLinkage(key);
  assert.equal(progress(), 3);
  assert.equal(state().skipLinkage(key, datasets[0], input), true);
  prepare(student, datasets[1]);
  state().selectLinkageDataset(student, missionId, datasets[1], true);
  assert.equal(getMissionLinkageCompletion(datasets, student, missionId, state()), null);
});

test('preview changes preserve linkage selection and conditions across reload', async () => {
  const student = 'preview-independent';
  prepare(student, datasets[0]);
  prepare(student, datasets[1]);
  const key = getMissionLinkageKey(student, missionId);
  for (const dataset of datasets.slice(0, 2))
    state().selectLinkageDataset(student, missionId, dataset, true);
  const before = structuredClone(state().linkageSelections[student][missionId]);
  state().saveLinkageDraft(key, 'preview-source', {
    datasetIds: ['population', 'facilities'],
    baseDatasetId: 'population',
    keys: [{ baseColumn: '지역', targets: { facilities: '지역' } }],
    aggregations: {},
    joinType: 'inner',
  });
  const config = structuredClone(state().linkageWorkspaces[key].config);
  state().setLinkagePreviewDataset(key, 'districts');
  assert.deepEqual(state().linkageSelections[student][missionId], before);
  assert.deepEqual(state().linkageWorkspaces[key].config, config);
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(state().linkageWorkspaces[key].previewDatasetId, 'districts');
  assert.deepEqual(state().linkageSelections[student][missionId], before);
  assert.deepEqual(state().linkageWorkspaces[key].config, config);
});

test('provided linkage samples load without student preprocessing and reject other missions or altered tables', async () => {
  const [reference] = getMissionLinkageReferences(missionId);
  assert.equal(getMissionLinkageReferences('unknown-mission').length, 0);
  assert.equal(getProvidedLinkageReference(reference, 'traffic-safety'), null);
  assert.equal(getLinkageDatasetReadiness(reference, 'sample-reader', missionId, {}).allowed, true);
  const descriptor = {
    id: reference.id,
    origin: reference.origin,
    active: reference.active,
    missionId,
    currentVersionId: reference.currentVersionId,
    versions: structuredClone(reference.versions),
  };
  const table = await loadDatasetTable(descriptor, {
    readFile: () => {
      throw new Error('should use the provided table');
    },
  });
  assert.deepEqual(table[0], ['지역', '기준연도', '생활인구', '생활편의시설수']);
  assert.equal(table.length, 41);
  assert.equal(new Set(table.slice(1).map(row => JSON.stringify(row.slice(0, 2)))).size, 40);
  table[1][2] = -1;
  assert.notEqual((await loadDatasetTable(descriptor))[1][2], -1);
  descriptor.versions[0].tableData[0][2] = -1;
  assert.equal(
    getLinkageDatasetReadiness(descriptor, 'sample-reader', missionId, {}).allowed,
    false
  );
  await assert.rejects(loadDatasetTable(descriptor), /연계용 데이터셋/);
});

test('one prepared practice dataset links to a provided sample and completes without repeating the first three stages', async () => {
  const student = 'provided-sample-linkage';
  const [reference] = getMissionLinkageReferences(missionId);
  const choices = getMissionLinkageDatasets(datasets, missionId);
  assert.equal(getMissionLinkageDatasets(choices, missionId).length, choices.length);
  const selection = () => getMissionLinkageSelection(choices, student, missionId, state());
  assert.equal(state().selectLinkageDataset(student, missionId, reference, true), true);
  assert.equal(
    selection().canConfigure,
    false,
    'a sample alone cannot replace a prepared practice dataset'
  );
  assert.equal(state().selectLinkageDataset(student, missionId, datasets[0], true), false);
  const regions = ['신북읍', '동면', '동내면', '신동면'];
  const practiceRows = rows.map(row => [regions['ABCD'.indexOf(row[0])], ...row.slice(1)]);
  const prepared = prepare(student, datasets[0], missionId, practiceRows);
  state().selectDataset(student, missionId, datasets[0].id);
  state().selectLinkageDataset(student, missionId, datasets[0], true);
  assert.equal(selection().canConfigure, true);
  const sampleTable = await loadDatasetTable(reference);
  const inputs = [
    {
      ...createPreprocessingTable(columns, practiceRows),
      ...datasets[0],
      name: '실습 데이터',
      versionId: 'v1',
    },
    {
      ...createPreprocessingTable(sampleTable[0], sampleTable.slice(1)),
      id: reference.id,
      name: reference.name,
      versionId: reference.currentVersionId,
      dataUnit: reference.dataUnit,
      classifications: reference.classifications,
    },
  ].map(input => ({
    ...input,
    fingerprint: selection().entries.find(entry => entry.dataset.id === input.id).fingerprint,
  }));
  const config = createLinkageConfig(inputs);
  config.aggregations[inputs[0].id] = [{ column: '인구', fn: 'avg', alias: '평균 인구' }];
  config.aggregations[reference.id] = [{ column: '생활인구', fn: 'avg', alias: '평균 생활인구' }];
  const result = runMissionLinkage(inputs, config);
  assert.equal(result.rows.length, 4);
  const key = getMissionLinkageKey(student, missionId);
  const sourceId = getLinkageSourceSignature(inputs);
  const run = {
    id: 'provided-sample-run',
    sourceId,
    config,
    result,
    status: 'success',
    sources: inputs.map(({ id, name }) => ({ id, name })),
  };
  state().saveLinkageDraft(key, sourceId, config);
  state().saveLinkageRun(key, run);
  assert.equal(state().completeLinkage(key, sourceId), true);
  assert.equal(getMissionLinkageCompletion(datasets, student, missionId, state()).id, run.id);
  assert.equal(
    getMissionPracticeState({ id: missionId, status: 'inProgress' }, student, datasets, state())
      .completedSteps,
    4
  );
  assert.equal(state().datasetSelections[student][missionId], datasets[0].id);
  const sampleKey = getMissionDatasetKey(student, missionId, reference.id);
  assert.equal(state().profilingRuns[sampleKey], undefined);
  assert.equal(state().governanceReviews[sampleKey], undefined);
  assert.equal(state().preprocessingSessions[sampleKey], undefined);
  assert.equal(
    getLinkageDatasetReadiness(reference, student, 'traffic-safety', state()).allowed,
    false
  );
  state().beginPreprocessingEdit(prepared.key, prepared.sourceId);
  assert.equal(selection().canConfigure, false);
  assert.equal(getMissionLinkageCompletion(datasets, student, missionId, state()), null);
});

test('linkage entry requires the selected practice dataset to finish preprocessing, regardless of provided references', () => {
  const student = 'linkage-entry-guard';
  const choices = getMissionLinkageDatasets(datasets, missionId);
  const access = () => getMissionLinkageEntryAccess(choices, student, missionId, state());
  assert.equal(access().allowed, false);
  state().selectDataset(student, missionId, datasets[0].id);
  assert.equal(access().allowed, false);
  prepare(student, datasets[1]);
  assert.equal(
    access().allowed,
    false,
    'another dataset completing preprocessing does not unlock the current selection'
  );
  const first = prepare(student, datasets[0]);
  assert.equal(access().allowed, true);
  state().beginPreprocessingEdit(first.key, first.sourceId);
  assert.equal(access().allowed, false);
  assert.match(access().reason, /수정 중/);
  state().cancelPreprocessingEdit(first.key);
  assert.equal(access().allowed, true);
  const [reference] = getMissionLinkageReferences(missionId);
  useStudentMissionStore.setState({
    datasetSelections: { ...state().datasetSelections, [student]: { [missionId]: reference.id } },
  });
  assert.equal(access().allowed, false, 'a reference cannot serve as the practice selection');
});
