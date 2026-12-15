import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDashboard,
  createDashboardWidget,
  getDashboardLayout,
  applyDashboardLayout,
  getDashboardPoints,
  getDashboardStatistic,
  getDashboardError,
  insertDashboardResult,
  getDashboardResultDropSpec,
  DASHBOARD_DROP_ITEM_ID,
  insertDashboardComponent,
  isDashboardComponent,
  getDashboardTextRows,
  hasDashboardAutoHeight,
  dashboardComponents,
  dashboardUsesDataset,
} from '../src/pages/student/missions/visualization/missionDashboard.js';

test('dashboard context belongs only to its selected dataset, including component-only dashboards', () => {
  const current = {
    datasetId: 'population',
    runs: [{ sourceSnapshot: { datasetId: 'population' } }],
  };
  assert.equal(dashboardUsesDataset(current, 'population'), true);
  assert.equal(dashboardUsesDataset(current, 'facilities'), false);
  assert.equal(
    dashboardUsesDataset(
      { ...current, runs: [...current.runs, { sourceSnapshot: { datasetId: 'facilities' } }] },
      'population'
    ),
    false
  );
  assert.equal(dashboardUsesDataset({ datasetId: 'population', runs: [] }, 'population'), true);
  assert.equal(dashboardUsesDataset(undefined, 'population'), false);
});

const run = {
  id: 'run1',
  status: 'success',
  method: 'basic',
  analysisType: 'trend',
  targetName: '기간별 집계',
  sourceSnapshot: { versionId: 'version-original' },
  result: {
    columns: ['기준연도', '수량'],
    rows: [
      [2023, 10],
      [2024, 20],
      [2025, '표시 제한'],
    ],
  },
};
const mission = { id: 'test-mission', title: '테스트 분석' };
const makeDashboard = () =>
  insertDashboardResult(createDashboard(mission, run), run, { x: 0, y: 0, w: 12, h: 9 });

test('dashboard widgets use actual saved analysis values without revealing suppressed or missing values', () => {
  const widget = createDashboardWidget('bar', run);
  assert.equal(widget.yColumn, '1');
  assert.deepEqual(
    getDashboardPoints(widget, run).map(item => item.value),
    [10, 20]
  );
  assert.equal(getDashboardStatistic({ ...widget, statistic: 'sum' }, run), 30);
  assert.equal(getDashboardStatistic({ ...widget, statistic: 'avg' }, run), 15);
  assert.equal(getDashboardStatistic({ ...widget, statistic: 'min' }, run), 10);
  assert.equal(getDashboardStatistic({ ...widget, statistic: 'max' }, run), 20);
  assert.equal(getDashboardStatistic({ ...widget, statistic: 'rows' }, run), 3);
  const values = {
    ...run,
    result: {
      columns: ['分類', '値'],
      rows: [
        ['A', -2],
        ['B', 3],
        ['C', null],
        ['D', ''],
        ['E', '표시 제한'],
      ],
    },
  };
  assert.deepEqual(
    getDashboardPoints({ ...widget, type: 'pie', xColumn: '0' }, values).map(item => item.value),
    [3]
  );
  assert.deepEqual(getDashboardPoints({ ...widget, type: 'scatter', xColumn: '0' }, values), []);
});

test('twelve-column layouts retain widget identity and size independently of order and enforce grid bounds', () => {
  const dashboard = makeDashboard();
  assert.equal(dashboard.widgets[0].type, 'line');
  const stat = createDashboardWidget('stat', run);
  stat.layout = { x: 4, y: 9, w: 4, h: 3 };
  dashboard.widgets.push(stat);
  const before = structuredClone(dashboard);
  const layout = getDashboardLayout(dashboard);
  assert.equal(layout[1].w, 4);
  const resized = layout.map(item => (item.i === stat.id ? { ...item, x: 8, w: 4, y: 0 } : item));
  const changed = applyDashboardLayout(dashboard, resized);
  assert.deepEqual(changed.widgets[1].layout, { x: 8, y: 0, w: 4, h: 3 });
  assert.deepEqual(dashboard, before);
  const reversed = { ...changed, widgets: [...changed.widgets].reverse() };
  assert.equal(getDashboardLayout(reversed)[0].i, stat.id);
  assert.equal(getDashboardLayout(reversed)[0].x, 8);
  const corrupt = { ...stat, layout: { x: 11, y: -2, w: 6, h: 0 } };
  assert.deepEqual(getDashboardLayout({ widgets: [corrupt] })[0], {
    i: stat.id,
    x: 6,
    y: 0,
    w: 6,
    h: 3,
    minW: 3,
    minH: 3,
  });
});

test('dashboard validation blocks missing source, invalid chart axes and empty dashboards', () => {
  const dashboard = makeDashboard();
  assert.equal(getDashboardError(dashboard, [run]), '');
  assert.ok(getDashboardError({ ...dashboard, title: '' }, [run]));
  assert.ok(getDashboardError({ ...dashboard, widgets: [] }, [run]));
  assert.ok(getDashboardError(dashboard, []));
  const chart = dashboard.widgets[0];
  assert.ok(
    getDashboardError({ ...dashboard, widgets: [{ ...chart, yColumn: '0', xColumn: '9' }] }, [run])
  );
  assert.equal(
    getDashboardError({ ...dashboard, widgets: [{ ...chart, type: 'table', yColumn: '' }] }, [run]),
    ''
  );
  const text = createDashboardWidget('text', run);
  assert.equal(getDashboardError({ ...dashboard, widgets: [text] }, []), '');
});

test('dashboard saves preserve immutable result versions and grid layout with separate drafts and student scopes', async () => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const { useStudentDashboardStore } = await import('../src/stores/useStudentDashboardStore.js');
  const state = () => useStudentDashboardStore.getState();
  const key = JSON.stringify(['student1', mission.id]);
  const dashboard = makeDashboard();
  assert.equal(state().saveDashboard(key, dashboard, [run], 'missing-run'), false);
  assert.equal(state().saveDashboard(key, dashboard, [run], run.id), true);
  const saved = structuredClone(state().saved[key]);
  assert.equal(saved.runs[0].sourceSnapshot.versionId, 'version-original');
  const draft = structuredClone(dashboard);
  draft.widgets[0].layout.w = 6;
  state().updateDraft(key, draft);
  assert.deepEqual(state().saved[key], saved);
  assert.equal(state().drafts[key].widgets[0].layout.w, 6);
  assert.equal(state().saved[key].dashboard.widgets[0].layout.w, 12);
  assert.equal(state().saved[JSON.stringify(['student2', mission.id])], undefined);
  const modifiedRun = structuredClone(run);
  modifiedRun.result.rows[0][1] = 999;
  assert.equal(state().saved[key].runs[0].result.rows[0][1], 10);
  await useStudentDashboardStore.persist.rehydrate();
  assert.deepEqual(state().saved[key], saved);
  assert.equal(state().drafts[key].widgets[0].layout.w, 6);
});

test('new dashboards start empty and result drops select an appropriate widget type', () => {
  const empty = createDashboard(mission, run);
  assert.deepEqual(empty.widgets, []);
  assert.ok(getDashboardError(empty, [run]));
  assert.deepEqual(getDashboardResultDropSpec(run), { type: 'line', w: 6, h: 9 });
  assert.equal(getDashboardResultDropSpec({ ...run, analysisType: 'query' }).type, 'table');
  assert.equal(getDashboardResultDropSpec({ ...run, method: 'sql' }).type, 'table');
  assert.equal(getDashboardResultDropSpec({ ...run, analysisType: 'regional' }).type, 'horizontal');
  assert.equal(
    getDashboardResultDropSpec({
      ...run,
      analysisType: 'legacy',
      result: { chart: { kind: 'scatter' } },
    }).type,
    'scatter'
  );
  const next = insertDashboardResult(empty, run, { x: 6, y: 4, w: 6, h: 9 });
  assert.deepEqual(empty.widgets, []);
  assert.deepEqual(next.widgets[0].layout, { x: 6, y: 4, w: 6, h: 9 });
  assert.equal(next.widgets[0].runId, run.id);
  assert.equal(next.widgets[0].type, 'line');
  assert.equal(getDashboardError(next, [run]), '');
});

test('dropping a result keeps collision-adjusted positions atomically and never stores the drag placeholder', () => {
  const original = makeDashboard();
  const before = structuredClone(original);
  const id = original.widgets[0].id;
  const layout = [
    { i: id, x: 0, y: 9, w: 12, h: 9 },
    { i: DASHBOARD_DROP_ITEM_ID, x: 6, y: 0, w: 6, h: 9 },
  ];
  const next = insertDashboardResult(original, run, layout[1], layout);
  assert.deepEqual(original, before);
  assert.deepEqual(next.widgets[0].layout, { x: 0, y: 9, w: 12, h: 9 });
  assert.deepEqual(next.widgets[1].layout, { x: 6, y: 0, w: 6, h: 9 });
  assert.notEqual(next.widgets[0].id, next.widgets[1].id);
  assert.ok(next.widgets.every(widget => widget.id !== DASHBOARD_DROP_ITEM_ID));
  assert.equal(next.widgets.length, 2);
});

test('heading, text and divider components can be placed and validated without an analysis source', () => {
  const empty = createDashboard(mission, run);
  let dashboard = insertDashboardComponent(empty, 'heading', { x: 0, y: 0, w: 12, h: 3 });
  dashboard = insertDashboardComponent(dashboard, 'text', { x: 0, y: 3, w: 12, h: 4 });
  dashboard = insertDashboardComponent(dashboard, 'divider', { x: 0, y: 7, w: 12, h: 2 });
  assert.deepEqual(empty.widgets, []);
  assert.deepEqual(
    dashboard.widgets.map(widget => widget.type),
    ['heading', 'text', 'divider']
  );
  assert.ok(dashboard.widgets.every(widget => isDashboardComponent(widget.type) && !widget.runId));
  assert.deepEqual(dashboard.widgets[2].layout, { x: 0, y: 7, w: 12, h: 2 });
  assert.equal(getDashboardLayout(dashboard)[2].minH, 2);
  assert.equal(getDashboardError(dashboard, []), '');
  assert.ok(
    getDashboardError({ ...dashboard, widgets: [{ ...dashboard.widgets[0], text: '  ' }] }, [])
  );
  assert.equal(insertDashboardComponent(dashboard, 'unknown'), dashboard);
  const outside = insertDashboardComponent(empty, 'divider', { x: 10, y: 0, w: 12, h: 0 });
  assert.deepEqual(outside.widgets[0].layout, { x: 0, y: 0, w: 12, h: 2 });
});

test('component-only dashboards save without fabricated dataset references and restore all content', async () => {
  const { useStudentDashboardStore } = await import('../src/stores/useStudentDashboardStore.js');
  const state = () => useStudentDashboardStore.getState();
  const key = JSON.stringify(['component-student', 'test-mission']);
  let dashboard = insertDashboardComponent(createDashboard(mission, run), 'heading');
  dashboard = insertDashboardComponent(dashboard, 'text');
  dashboard = insertDashboardComponent(dashboard, 'divider');
  dashboard.widgets[1].text = '설명 및 주요 시사점';
  assert.equal(state().saveDashboard(key, dashboard, [run], run.id), true);
  const saved = structuredClone(state().saved[key]);
  assert.deepEqual(saved.runs, []);
  assert.deepEqual(
    saved.dashboard.widgets.map(widget => widget.type),
    ['heading', 'text', 'divider']
  );
  dashboard.widgets[1].text = '저장 이후 변경';
  assert.equal(saved.dashboard.widgets[1].text, '설명 및 주요 시사점');
  await useStudentDashboardStore.persist.rehydrate();
  assert.deepEqual(state().saved[key], saved);
});

test('text components fit one line by default and grow only for additional content lines', () => {
  assert.equal(getDashboardTextRows(24), 2);
  assert.equal(getDashboardTextRows(48), 3);
  assert.equal(getDashboardTextRows(72), 4);
  assert.equal(getDashboardTextRows(120), 5);
  for (const type of ['heading', 'text']) {
    assert.equal(dashboardComponents.find(component => component.type === type).h, 2);
    const dashboard = insertDashboardComponent(createDashboard(mission, run), type);
    const widget = dashboard.widgets[0];
    assert.equal(widget.layout.h, 2);
    assert.equal(getDashboardLayout(dashboard)[0].minH, 2);
    assert.equal(hasDashboardAutoHeight(widget), true);
  }
});

test('manual text heights remain available while charts and dividers never auto-fit text content', () => {
  const dashboard = insertDashboardComponent(createDashboard(mission, run), 'text', {
    x: 0,
    y: 0,
    w: 6,
    h: 8,
  });
  const widget = { ...dashboard.widgets[0], autoHeight: false };
  assert.equal(hasDashboardAutoHeight(widget), false);
  assert.equal(getDashboardLayout({ widgets: [widget] })[0].h, 8);
  assert.equal(hasDashboardAutoHeight(createDashboardWidget('line', run)), false);
  assert.equal(hasDashboardAutoHeight({ type: 'divider' }), false);
});

test('legacy and mock text components without optional titles do not crash dashboard validation', () => {
  const dashboard = {
    title: '제출한 대시보드',
    widgets: [
      { id: 'heading', type: 'heading', text: '지역별 분석 결과' },
      { id: 'text', type: 'text', text: '저장된 분석 설명' },
      { id: 'divider', type: 'divider' },
    ],
  };
  const original = structuredClone(dashboard);
  assert.equal(getDashboardError(dashboard, []), '');
  assert.deepEqual(dashboard, original);
  assert.match(
    getDashboardError({ ...dashboard, widgets: [{ type: 'heading' }] }, []),
    /제목 내용/
  );
  assert.match(getDashboardError({ widgets: [] }, []), /대시보드 제목/);
  assert.match(getDashboardError({ title: '대시보드' }, []), /위젯/);
  assert.match(
    getDashboardError({ title: '대시보드', widgets: [{ type: 'bar' }] }, []),
    /위젯 제목/
  );
});
