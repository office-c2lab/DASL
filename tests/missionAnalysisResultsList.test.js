import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDashboard,
  createDashboardWidget,
} from '../src/pages/student/missions/visualization/missionDashboard.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentAnalysisStore } = await import('../src/stores/useStudentAnalysisStore.js');
const { useStudentDashboardStore } = await import('../src/stores/useStudentDashboardStore.js');
const state = () => useStudentAnalysisStore.getState();
const key = JSON.stringify(['student1', 'mission1']);
const otherKey = JSON.stringify(['student2', 'mission1']);
const run = {
  id: 'confirmed',
  status: 'success',
  method: 'basic',
  analysisType: 'query',
  targetName: '테스트 데이터',
  fingerprint: 'input-v1',
  sourceSnapshot: { versionId: 'v1', fingerprint: 'input-v1' },
  result: {
    columns: ['지역', '인구'],
    rows: [
      ['A', 10],
      ['B', 20],
    ],
  },
};
const old = { ...run, id: 'old' };
const workspace = {
  activeRunId: run.id,
  viewedRunId: old.id,
  tab: 'history',
  columns: [],
  analysisType: 'query',
  filters: [{ column: '지역', operator: 'eq', value: 'A' }],
};

function seed() {
  useStudentAnalysisStore.setState({
    runs: { [key]: [old, run], [otherKey]: [run] },
    workspaces: { [key]: structuredClone(workspace), [otherKey]: structuredClone(workspace) },
    completions: {
      [key]: { runId: run.id, completedAt: '2026-12-09' },
      [otherKey]: { runId: run.id },
    },
  });
}

test('deleting a past analysis result clears only its viewing reference and keeps current completion and draft conditions', () => {
  seed();
  assert.equal(state().deleteRun(key, old.id), true);
  assert.deepEqual(state().runs[key], [run]);
  assert.equal(state().workspaces[key].viewedRunId, null);
  assert.equal(state().workspaces[key].activeRunId, run.id);
  assert.deepEqual(state().workspaces[key].filters, workspace.filters);
  assert.equal(state().completions[key].runId, run.id);
  assert.deepEqual(state().runs[otherKey], [run]);
  assert.equal(state().workspaces[otherKey].viewedRunId, old.id);
  assert.equal(state().deleteRun(key, 'missing'), false);
});

test('deleting a confirmed result invalidates completion and active view but preserves saved dashboard snapshots after reload', async () => {
  seed();
  state().updateWorkspace(key, { viewedRunId: run.id });
  const dashboard = createDashboard({ id: 'mission1', title: '저장된 대시보드' }, run);
  dashboard.widgets.push(createDashboardWidget('table', run));
  assert.equal(
    useStudentDashboardStore.getState().saveDashboard(key, dashboard, [run], run.id),
    true
  );
  const saved = structuredClone(useStudentDashboardStore.getState().saved[key]);
  assert.equal(state().deleteRun(key, run.id), true);
  assert.deepEqual(state().runs[key], [old]);
  assert.equal(state().workspaces[key].activeRunId, null);
  assert.equal(state().workspaces[key].viewedRunId, null);
  assert.equal(state().completions[key], undefined);
  assert.equal(state().completions[otherKey].runId, run.id);
  assert.deepEqual(useStudentDashboardStore.getState().saved[key], saved);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.deepEqual(state().runs[key], [old]);
  assert.equal(state().completions[key], undefined);
  assert.deepEqual(useStudentDashboardStore.getState().saved[key].runs[0].result, run.result);
  assert.equal(state().deleteRun(key, old.id), true);
  assert.deepEqual(state().runs[key], []);
});

test('result names can be changed without altering analysis values, conditions, completion or other students', async () => {
  seed();
  const before = structuredClone(state().runs[key][1]);
  assert.equal(state().renameRun(key, run.id, '  지역별 인구 현황  '), true);
  assert.equal(state().runs[key][1].resultName, '지역별 인구 현황');
  assert.deepEqual(state().runs[key][1].result, before.result);
  assert.deepEqual(state().runs[key][1].sourceSnapshot, before.sourceSnapshot);
  assert.equal(state().completions[key].runId, run.id);
  assert.equal(state().runs[otherKey][0].resultName, undefined);
  assert.equal(state().renameRun(key, run.id, '   '), false);
  assert.equal(state().renameRun(key, run.id, 'a'.repeat(101)), false);
  assert.equal(state().renameRun('missing', run.id, '결과'), false);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.equal(state().runs[key][1].resultName, '지역별 인구 현황');
});

test('bulk result deletion applies once and preserves unselected results and saved dashboard copies', () => {
  seed();
  const third = { ...run, id: 'third' };
  state().saveRun(key, third, { activate: false });
  let changes = 0;
  const unsubscribe = useStudentAnalysisStore.subscribe(() => changes++);
  assert.equal(state().deleteRuns(key, [old.id, run.id, 'missing']), true);
  unsubscribe();
  assert.equal(changes, 1);
  assert.deepEqual(state().runs[key], [third]);
  assert.equal(state().workspaces[key].activeRunId, null);
  assert.equal(state().workspaces[key].viewedRunId, null);
  assert.equal(state().completions[key], undefined);
  assert.deepEqual(state().runs[otherKey], [run]);
  assert.equal(state().deleteRuns(key, []), false);
});

test('analysis result search matches names, source datasets, types and concise conditions', async () => {
  const { filterAnalysisResults, getAnalysisResultName, getAnalysisConditionSummary } =
    await import('../src/pages/student/missions/analysis/missionAnalysisResultsList.js');
  const named = { ...run, resultName: '지역별 인구 현황' };
  const outlier = {
    ...run,
    id: 'outlier',
    targetName: '시설 이용 데이터',
    analysisType: 'outlier',
    columns: ['이용건수'],
    outlierSettings: { method: 'range', lower: 0, upper: 100 },
  };
  assert.equal(getAnalysisResultName(named), '지역별 인구 현황');
  assert.ok(getAnalysisResultName(outlier).includes('이용건수'));
  assert.deepEqual(filterAnalysisResults([named, outlier], '인구'), [named]);
  assert.deepEqual(filterAnalysisResults([named, outlier], '시설 이용'), [outlier]);
  assert.deepEqual(filterAnalysisResults([named, outlier], '이상값'), [outlier]);
  assert.ok(getAnalysisConditionSummary(outlier).includes('사용자 지정 범위'));
  assert.deepEqual(filterAnalysisResults([named, outlier], '없는 결과'), []);
  assert.deepEqual(filterAnalysisResults([named, outlier], '   '), [named, outlier]);
});
