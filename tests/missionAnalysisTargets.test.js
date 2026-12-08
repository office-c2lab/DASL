import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  getAnalysisTargets,
  getAnalysisColumns,
  runMissionAnalysis,
} from '../src/pages/student/missions/analysis/missionAnalysis.js';

const mission = { title: '지역별 생활환경 연계 분석' };
const input = {
  ...createPreprocessingTable(
    ['지역', '인구', '비고'],
    [
      ['A', 10, ''],
      ['B', 20, ''],
      ['C', 30, ''],
    ]
  ),
  id: 'population',
  name: '인구 현황',
  fingerprint: 'prepared-v1',
};

test('analysis targets use preprocessed rows and the supplied confirmed linkage snapshot', () => {
  const completion = {
    id: 'run1',
    status: 'success',
    sourceId: 'linkage-v1',
    result: {
      columns: ['지역', '인구 합계'],
      rows: [['A', 60]],
      columnTypes: { 지역: 'text', '인구 합계': 'integer' },
    },
  };
  const targets = getAnalysisTargets(mission, [input], completion);
  assert.equal(targets.length, 2);
  assert.equal(targets[0].kind, 'preprocessed');
  assert.equal(targets[0].source, input);
  assert.equal(targets[1].source, completion.result);
  assert.equal(targets[1].name, '지역별 생활환경 연계 데이터');
  assert.notEqual(
    getAnalysisTargets(mission, [input], { ...completion, id: 'run2' })[1].fingerprint,
    targets[1].fingerprint
  );
  assert.equal(getAnalysisTargets(mission, [input], null).length, 1);
  assert.equal(getAnalysisTargets(mission, [input], { status: 'skipped' }).length, 1);
});

test('analysis ignores restricted columns and rejects invalid, empty and fully masked analysis conditions', () => {
  const [target] = getAnalysisTargets(mission, [input]);
  assert.deepEqual(getAnalysisColumns(target), ['인구']);
  const [stat] = runMissionAnalysis(target, ['인구']);
  assert.equal(stat.min, 10);
  assert.equal(stat.max, 30);
  assert.equal(stat.mean, 20);
  assert.throws(() => runMissionAnalysis(target, []), /숫자 컬럼/);
  assert.throws(() => runMissionAnalysis(target, ['지역']), /숫자 컬럼/);
  assert.throws(() => runMissionAnalysis(target, ['인구', '인구']), /숫자 컬럼/);
  const restricted = { ...target, source: { ...input, classifications: { 인구: 'sensitive' } } };
  assert.deepEqual(getAnalysisColumns(restricted), []);
  assert.throws(() => runMissionAnalysis(restricted, ['인구']), /숫자 컬럼/);
  const masked = { ...target, source: { ...input, rows: [['A', '표시 제한', null]] } };
  assert.throws(() => runMissionAnalysis(masked, ['인구']), /분석 가능한 값/);
});

test('individual data keeps small sample statistics suppressed', () => {
  const [target] = getAnalysisTargets(mission, [{ ...input, dataUnit: 'individual' }]);
  const [stat] = runMissionAnalysis(target, ['인구']);
  for (const field of ['count', 'min', 'max', 'mean']) assert.equal(stat[field], '표시 제한');
});

test('analysis selection, conditions and immutable run history persist separately per student and mission', async () => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const { useStudentAnalysisStore } = await import('../src/stores/useStudentAnalysisStore.js');
  const key = JSON.stringify(['student1', 'mission1']);
  const other = JSON.stringify(['student2', 'mission1']);
  const state = () => useStudentAnalysisStore.getState();
  state().updateWorkspace(key, {
    selection: { id: 'preprocessed:population', fingerprint: input.fingerprint },
    columns: ['인구'],
  });
  const run = {
    id: 'analysis1',
    targetId: 'preprocessed:population',
    columns: ['인구'],
    result: [{ column: '인구', mean: 20 }],
  };
  state().saveRun(key, run);
  run.result[0].mean = 999;
  assert.equal(state().runs[key][0].result[0].mean, 20);
  state().updateWorkspace(key, { previewTargetId: 'preprocessed:facilities' });
  assert.equal(state().workspaces[key].selection.id, 'preprocessed:population');
  assert.deepEqual(state().workspaces[key].columns, ['인구']);
  assert.equal(state().workspaces[key].activeRunId, 'analysis1');
  state().updateWorkspace(key, { columns: [], activeRunId: null });
  assert.equal(state().runs[key].length, 1);
  assert.equal(state().workspaces[other], undefined);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.equal(state().runs[key][0].id, 'analysis1');
  assert.deepEqual(state().workspaces[key].columns, []);
  assert.equal(state().workspaces[key].previewTargetId, 'preprocessed:facilities');
});
