import test from 'node:test';
import { filterAnalysisResults } from '../src/pages/student/missions/analysis/missionAnalysisResultsList.js';
import assert from 'node:assert/strict';
import { getCompletedAnalysisRuns } from '../src/pages/student/missions/analysis/missionAnalysisResultsList.js';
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

test('chart preferences persist per analysis result without changing data, conditions or completion', async () => {
  seed();
  const before = structuredClone({
    runs: state().runs,
    workspaces: state().workspaces,
    completions: state().completions,
  });
  assert.equal(
    state().updateChartSettings(key, run.id, { chartType: 'line', xColumn: 'row', yColumn: '1' }),
    true
  );
  assert.equal(state().updateChartSettings(key, old.id, { chartType: 'pie', xColumn: '0' }), true);
  const currentSettings = { chartType: 'line', xColumn: 'row', yColumn: '1' };
  const oldSettings = { chartType: 'pie', xColumn: '0', yColumn: '1' };
  const persisted = storage.get('dasl.studentMissionAnalysis');
  useStudentAnalysisStore.setState({ runs: {}, workspaces: {}, completions: {} });
  storage.set('dasl.studentMissionAnalysis', persisted);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.deepEqual(state().runs[key][1], {
    ...before.runs[key][1],
    chartSettings: currentSettings,
  });
  assert.deepEqual(state().runs[key][0], { ...before.runs[key][0], chartSettings: oldSettings });
  assert.deepEqual(state().runs[otherKey], before.runs[otherKey]);
  assert.deepEqual(state().workspaces, before.workspaces);
  assert.deepEqual(state().completions, before.completions);
  assert.equal(state().deleteRun(key, old.id), true);
  assert.deepEqual(state().runs[key][0].chartSettings, currentSettings);
});

test('invalid chart selections and unsuccessful or missing results do not change saved preferences', () => {
  seed();
  state().saveRun(key, { ...run, id: 'failed', status: 'error' }, { activate: false });
  const before = structuredClone(state().runs);
  for (const patch of [
    { chartType: 'unknown' },
    { chartType: 'scatter' },
    { xColumn: 'missing' },
    { yColumn: '0' },
    { yColumn: '99' },
  ])
    assert.equal(state().updateChartSettings(key, run.id, patch), false);
  assert.equal(state().updateChartSettings(key, 'failed', { chartType: 'line' }), false);
  assert.equal(state().updateChartSettings(key, 'missing', { chartType: 'line' }), false);
  assert.equal(state().updateChartSettings('missing', run.id, { chartType: 'line' }), false);
  assert.deepEqual(state().runs, before);
});

test('switching to scatter persists valid numeric axes and preserves explicit axis swaps', () => {
  seed();
  state().saveRun(key, {
    ...run,
    id: 'numeric',
    result: {
      columns: ['지역', 'X', 'Y'],
      rows: [
        ['A', 10, 20],
        ['B', 30, 40],
      ],
    },
  });
  assert.equal(state().updateChartSettings(key, 'numeric', { chartType: 'scatter' }), true);
  assert.deepEqual(state().runs[key][2].chartSettings, {
    chartType: 'scatter',
    xColumn: '2',
    yColumn: '1',
  });
  assert.equal(state().updateChartSettings(key, 'numeric', { xColumn: '1', yColumn: '2' }), true);
  assert.deepEqual(state().runs[key][2].chartSettings, {
    chartType: 'scatter',
    xColumn: '1',
    yColumn: '2',
  });
});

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
  assert.ok(getAnalysisConditionSummary(outlier).includes('이전 이상값 탐색'));
  assert.deepEqual(filterAnalysisResults([named, outlier], '없는 결과'), []);
  assert.deepEqual(filterAnalysisResults([named, outlier], '   '), [named, outlier]);
});

test('executed results enter the list only after explicit completion and earlier completed results remain after reruns and reload', async () => {
  const resultKey = JSON.stringify(['student-results', 'mission-results']);
  const executed = { ...run, id: 'executed-first', targetId: 'target', columns: [], filters: [] };
  state().updateWorkspace(resultKey, {
    selection: { id: 'target', fingerprint: executed.fingerprint },
    analysisType: 'query',
    columns: [],
    filters: [],
  });
  state().saveRun(resultKey, executed);
  const results = () =>
    getCompletedAnalysisRuns(state().runs[resultKey], state().completions[resultKey]);
  assert.equal(results().length, 0);
  state().saveRun(
    resultKey,
    { ...executed, id: 'failed-execution', status: 'error', result: null },
    { activate: false }
  );
  assert.equal(state().completeRun(resultKey, 'failed-execution'), false);
  assert.equal(results().length, 0);
  assert.equal(state().completeRun(resultKey, executed.id), true);
  assert.deepEqual(
    results().map(item => item.id),
    [executed.id]
  );
  const completed = state().runs[resultKey].find(item => item.id === executed.id);
  assert.ok(completed.completedAt);
  state().saveRun(resultKey, { ...completed, id: 'executed-second' });
  assert.equal(state().runs[resultKey].at(-1).completedAt, undefined);
  assert.deepEqual(
    results().map(item => item.id),
    [executed.id]
  );
  assert.equal(state().completeRun(resultKey, 'executed-second'), true);
  assert.deepEqual(
    results().map(item => item.id),
    [executed.id, 'executed-second']
  );
  await useStudentAnalysisStore.persist.rehydrate();
  assert.deepEqual(
    results().map(item => item.id),
    [executed.id, 'executed-second']
  );
  assert.equal(state().deleteRun(resultKey, executed.id), true);
  assert.deepEqual(
    results().map(item => item.id),
    ['executed-second']
  );
});

test('legacy current completions remain visible and retain completion when another result is completed', () => {
  seed();
  assert.deepEqual(
    getCompletedAnalysisRuns(state().runs[key], state().completions[key]).map(item => item.id),
    [run.id]
  );
  const next = { ...run, id: 'next-completed', targetId: 'target', filters: [] };
  state().updateWorkspace(key, {
    selection: { id: 'target', fingerprint: next.fingerprint },
    filters: [],
    viewedRunId: null,
  });
  state().saveRun(key, next);
  assert.equal(state().completeRun(key, next.id), true);
  assert.equal(state().runs[key].find(item => item.id === run.id).completedAt, '2026-12-09');
  assert.deepEqual(
    getCompletedAnalysisRuns(state().runs[key], state().completions[key]).map(item => item.id),
    [run.id, next.id]
  );
});

test('missing search text is treated as an empty query', () => {
  const runs = [{ id: 'saved', resultName: '저장된 분석 결과' }];
  assert.equal(filterAnalysisResults(runs, undefined), runs);
  assert.equal(filterAnalysisResults(runs, null), runs);
});
