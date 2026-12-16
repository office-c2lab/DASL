import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getActiveAnalysisRun,
  analysisWorkspaceMatchesRun,
} from '../src/pages/student/missions/analysis/missionAnalysisState.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentAnalysisStore } = await import('../src/stores/useStudentAnalysisStore.js');
const state = () => useStudentAnalysisStore.getState();
const key = JSON.stringify(['draft-results', 'mission']);
const target = { id: 'preprocessed:data', fingerprint: 'prepared-v1' };
const workspace = {
  selection: { id: target.id, fingerprint: target.fingerprint },
  analysisMethod: 'basic',
  analysisType: 'basic',
  columns: [],
  dimension: '',
  groupBy: [],
  aggregations: [{ id: 'total', column: '인구', fn: 'sum', name: '인구 합계' }],
  filters: [],
};
const run = {
  id: 'executed',
  targetId: target.id,
  fingerprint: target.fingerprint,
  method: 'basic',
  analysisType: 'basic',
  columns: [],
  dimension: '',
  groupBy: [],
  aggregations: workspace.aggregations,
  filters: [],
  status: 'success',
  sourceSnapshot: { datasetId: 'data', versionId: 'v1', fingerprint: target.fingerprint },
  result: { columns: ['인구 합계'], rows: [[30]] },
};
function seed() {
  useStudentAnalysisStore.setState({ workspaces: {}, runs: {}, completions: {} });
  state().updateWorkspace(key, structuredClone(workspace));
  state().saveRun(key, structuredClone(run));
}
const displayed = () =>
  getActiveAnalysisRun({ history: state().runs[key], workspace: state().workspaces[key], target });

test('type, columns, filters, dimension, grouping and aggregation edits preserve the last execution', async () => {
  const patches = [
    { analysisType: 'query', columns: ['지역', '인구'] },
    { analysisType: 'distribution', columns: ['인구'] },
    { filters: [{ column: '지역', operator: 'eq', value: '서울' }] },
    { groupBy: ['지역'] },
    { aggregations: [{ id: 'avg', column: '인구', fn: 'avg', name: '평균' }] },
    { analysisType: 'trend', dimension: '연도' },
  ];
  for (const patch of patches) {
    seed();
    const executed = displayed();
    const saved = structuredClone(executed);
    state().updateWorkspace(key, patch);
    assert.equal(displayed(), executed);
    assert.deepEqual(displayed(), saved);
    assert.equal(state().workspaces[key].activeRunId, run.id);
    assert.equal(analysisWorkspaceMatchesRun(state().workspaces[key], displayed()), false);
    assert.equal(state().completeRun(key, run.id), false);
    await useStudentAnalysisStore.persist.rehydrate();
    assert.deepEqual(displayed(), saved);
  }
});

test('a failed execution retains the previous result; a successful execution replaces it', () => {
  seed();
  state().updateWorkspace(key, { analysisType: 'query', columns: ['인구'] });
  const previous = displayed();
  state().saveRun(
    key,
    { ...run, id: 'failed', status: 'error', result: null },
    { activate: false }
  );
  assert.equal(displayed(), previous);
  state().saveRun(key, {
    ...run,
    id: 'new',
    analysisType: 'query',
    columns: ['인구'],
    result: { columns: ['인구'], rows: [[10], [20]] },
  });
  assert.equal(displayed().id, 'new');
  assert.deepEqual(displayed().result.rows, [[10], [20]]);
  assert.deepEqual(previous.result.rows, [[30]]);
});

test('result selection does not reuse another dataset, input revision, missing or failed run', () => {
  seed();
  for (const other of [{ ...target, id: 'other' }, { ...target, fingerprint: 'prepared-v2' }, null])
    assert.equal(
      getActiveAnalysisRun({
        history: state().runs[key],
        workspace: state().workspaces[key],
        target: other,
      }),
      null
    );
  assert.equal(
    getActiveAnalysisRun({ history: [], workspace: state().workspaces[key], target }),
    null
  );
  assert.equal(
    getActiveAnalysisRun({
      history: [{ ...run, status: 'error', result: null }],
      workspace: state().workspaces[key],
      target,
    }),
    null
  );
});
