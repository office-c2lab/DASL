import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  createLinkageConfig,
  runMissionLinkage,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import {
  createStudentLinkageDataset,
  getStudentGeneratedDatasetTable,
} from '../src/pages/student/missions/dataset/studentGeneratedDatasets.js';
import { getMissionDatasets } from '../src/pages/student/missions/dataset/studentMissionDatasetData.js';
import { getAnalysisTargets } from '../src/pages/student/missions/analysis/missionAnalysis.js';
import { loadDatasetTable } from '../src/services/loadDatasetTable.js';

const mission = { id: 'public-facilities', title: '공공시설 분포 및 접근성 분석' };
function makeRun(id = 'run1') {
  const rows = ['소규모', '공개A', '공개B'].flatMap((region, index) =>
    Array.from({ length: index === 0 ? 2 : 5 }, () => [region, 10])
  );
  const inputs = ['population', 'facilities'].map(inputId => ({
    ...createPreprocessingTable(['지역', '값'], rows),
    id: inputId,
    name: inputId,
  }));
  const config = createLinkageConfig(inputs);
  config.aggregations = Object.fromEntries(
    inputs.map(input => [input.id, [{ column: '__rows__', fn: 'count', alias: `${input.id} 수` }]])
  );
  const result = runMissionLinkage(inputs, config);
  return {
    id,
    status: 'success',
    sourceId: 'test-source',
    savedAt: new Date().toISOString(),
    config,
    result,
    sources: inputs.map(input => ({
      id: input.id,
      name: input.name,
      versionId: 'v1',
      fileAssetId: 'source-file',
    })),
  };
}

test('published datasets keep an independent protected table, provenance and repeat-confirm identity', async () => {
  const run = makeRun();
  const dataset = createStudentLinkageDataset('student1', mission, run);
  assert.equal(dataset.ownerRole, 'student');
  assert.equal(dataset.ownerStudentId, 'student1');
  assert.equal(dataset.origin, 'student-linkage');
  assert.equal(dataset.provenance.runId, run.id);
  assert.equal(dataset.rowCount, 3);
  assert.equal(dataset.versions[0].tableData[0][1], '표시 제한');
  assert.equal(createStudentLinkageDataset('student1', mission, run, [dataset]), dataset);
  const next = createStudentLinkageDataset('student1', mission, makeRun('run2'), [dataset]);
  assert.notEqual(next.id, dataset.id);
  assert.equal(next.name, `${dataset.name} (2)`);
  const table = await loadDatasetTable(dataset, {
    readFile() {
      throw new Error('Generated tables must not read professor-owned files');
    },
  });
  assert.deepEqual(table, [run.result.columns, ...run.result.rows]);
  table[1][1] = 999;
  run.result.rows[1][1] = 999;
  assert.equal(getStudentGeneratedDatasetTable(dataset)[1][1], '표시 제한');
  assert.equal(getStudentGeneratedDatasetTable(dataset)[2][1], 5);
});

test('mission dataset catalogs isolate generated datasets by student and mission', () => {
  const own = createStudentLinkageDataset('student1', mission, makeRun());
  const other = createStudentLinkageDataset('student2', mission, makeRun());
  const otherMission = createStudentLinkageDataset(
    'student1',
    { ...mission, id: 'traffic-safety' },
    makeRun()
  );
  const provided = [{ id: 'population', active: true }];
  const catalog = {
    student1: { [own.id]: own, [other.id]: other, [otherMission.id]: otherMission },
    student2: { [other.id]: other },
  };
  assert.deepEqual(getMissionDatasets(mission.id, provided), provided);
  assert.deepEqual(
    getMissionDatasets(mission.id, provided, 'student1', catalog).map(item => item.id),
    ['population', own.id]
  );
  assert.deepEqual(
    getMissionDatasets(mission.id, provided, 'student2', catalog).map(item => item.id),
    ['population', other.id]
  );
});

test('published datasets remain analysis targets after their source run changes and are not duplicated after preprocessing', () => {
  const run = makeRun();
  const own = createStudentLinkageDataset('student1', mission, run);
  const targets = getAnalysisTargets(mission, [], null, [own]);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].kind, 'linked');
  assert.deepEqual(targets[0].source.rows, run.result.rows);
  const processed = {
    ...createPreprocessingTable(run.result.columns, run.result.rows.slice(1)),
    id: own.id,
    name: own.name,
    fingerprint: 'processed-v2',
  };
  const prepared = getAnalysisTargets(mission, [processed], run, [own]);
  assert.equal(prepared.length, 1);
  assert.equal(prepared[0].source, processed);
  assert.equal(prepared[0].source.rows.length, 2);
});

test('only eligible protected results can be registered and damaged stored tables are rejected', () => {
  const run = makeRun();
  assert.throws(() =>
    createStudentLinkageDataset('student1', mission, { ...run, status: 'error' })
  );
  assert.throws(() =>
    createStudentLinkageDataset('student1', mission, {
      ...run,
      result: { ...run.result, rows: [] },
    })
  );
  assert.throws(() =>
    createStudentLinkageDataset('student1', mission, {
      ...run,
      result: { ...run.result, privacyVersion: 0 },
    })
  );
  const dataset = createStudentLinkageDataset('student1', mission, run);
  dataset.versions[0].tableData.pop();
  assert.throws(() => getStudentGeneratedDatasetTable(dataset), /저장 내용/);
});

test('completion publishes once, editing keeps snapshots, and legacy confirmed results migrate on reload', async () => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
  const state = () => useStudentMissionStore.getState();
  const key = JSON.stringify(['student1', mission.id]);
  const run = makeRun();
  state().saveLinkageRun(key, run);
  assert.equal(state().studentDatasets.student1, undefined);
  assert.equal(state().completeLinkage(key, run.sourceId), true);
  const [dataset] = Object.values(state().studentDatasets.student1);
  assert.equal(Object.values(state().studentDatasets.student1).length, 1);
  assert.equal(state().completeLinkage(key, run.sourceId), true);
  assert.equal(Object.values(state().studentDatasets.student1).length, 1);
  state().beginLinkageEdit(key);
  assert.deepEqual(
    getStudentGeneratedDatasetTable(state().studentDatasets.student1[dataset.id]),
    getStudentGeneratedDatasetTable(dataset)
  );
  state().cancelLinkageEdit(key);
  useStudentMissionStore.setState({ studentDatasets: {} });
  await useStudentMissionStore.persist.rehydrate();
  assert.equal(Object.values(state().studentDatasets.student1).length, 1);
  assert.equal(state().studentDatasets.student1[dataset.id].provenance.runId, run.id);
});

test('deleting an owned generated dataset clears selection, preserves history and stays deleted after hydration', async () => {
  const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
  const state = () => useStudentMissionStore.getState();
  const run = makeRun('delete-run');
  const own = createStudentLinkageDataset('student1', mission, run);
  const other = createStudentLinkageDataset('student2', mission, run);
  const key = JSON.stringify(['student1', mission.id]);
  useStudentMissionStore.setState({
    studentDatasets: {
      student1: {
        [own.id]: own,
        [other.id]: other,
        population: { id: 'population', active: true },
      },
      student2: { [other.id]: other },
    },
    datasetSelections: {
      student1: { [mission.id]: [own.id], 'traffic-safety': 'population' },
      student2: { [mission.id]: other.id },
    },
    linkageWorkspaces: { [key]: { confirmedRunId: run.id } },
    linkageRuns: { [key]: [run] },
  });
  assert.equal(state().deleteStudentDataset('student1', mission.id, 'population'), false);
  assert.equal(state().deleteStudentDataset('student1', mission.id, other.id), false);
  assert.equal(state().deleteStudentDataset('student1', 'traffic-safety', own.id), false);
  assert.equal(state().deleteStudentDataset('student1', mission.id, own.id), true);
  assert.equal(state().studentDatasets.student1[own.id].active, false);
  assert.ok(state().studentDatasets.student1[own.id].deletedAt);
  assert.equal(state().datasetSelections.student1[mission.id], null);
  assert.equal(state().datasetSelections.student1['traffic-safety'], 'population');
  assert.equal(state().datasetSelections.student2[mission.id], other.id);
  assert.deepEqual(state().linkageRuns[key], [run]);
  assert.equal(state().studentDatasets.student2[other.id].active, true);
  await useStudentMissionStore.persist.rehydrate();
  state().registerConfirmedLinkageDatasets();
  assert.equal(state().studentDatasets.student1[own.id].active, false);
  assert.deepEqual(getMissionDatasets(mission.id, [], 'student1', state().studentDatasets), []);
  assert.deepEqual(
    getAnalysisTargets(
      mission,
      [],
      run,
      Object.values(state().studentDatasets.student1).filter(
        dataset => dataset.ownerStudentId === 'student1'
      )
    ),
    []
  );
  assert.equal(state().deleteStudentDataset('student1', mission.id, own.id), false);
});
