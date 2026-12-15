import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIXED_DASHBOARD_DESIGN,
  createFixedResultWidget,
  getFixedChartTypeOptions,
  normalizeFixedDashboard,
  moveFixedDashboardWidget,
  updateFixedWidget,
  getFixedDashboardRegions,
} from '../src/pages/student/missions/visualization/fixedDashboard.js';
import {
  getDashboardError,
  getDashboardPoints,
} from '../src/pages/student/missions/visualization/missionDashboard.js';

const mission = { id: 'population', title: '인구 분석' };
const run = {
  id: 'run-1',
  status: 'success',
  method: 'basic',
  analysisType: 'basic',
  sourceSnapshot: { datasetId: 'population-data' },
  targetName: '인구 현황',
  result: {
    columns: ['지역', '인구', '세대'],
    rows: [
      ['A', 100, 40],
      ['B', 200, 80],
    ],
  },
};

test('fixed design converts legacy content without changing the saved source or chart values', () => {
  const chart = createFixedResultWidget(run, 'bar');
  const table = createFixedResultWidget(run, 'table');
  const source = {
    title: '인구 분석',
    widgets: [
      { type: 'heading', text: '인구 분석' },
      { type: 'text', text: '지역별 차이' },
      { type: 'divider' },
      { ...chart, color: 'navy', axis: false, layout: { x: 5, y: 40, w: 3, h: 18 } },
      table,
    ],
  };
  const before = structuredClone(source);
  const fixed = normalizeFixedDashboard(source, mission, run, [run]);
  assert.deepEqual(source, before);
  assert.equal(fixed.design, FIXED_DASHBOARD_DESIGN);
  assert.equal(fixed.datasetId, 'population-data');
  assert.equal(fixed.description, '지역별 차이');
  assert.deepEqual(
    fixed.widgets.map(item => item.id),
    [chart.id, table.id]
  );
  assert.deepEqual(fixed.widgets[0].layout, { x: 0, y: 0, w: 12, h: 320 });
  assert.deepEqual(fixed.widgets[1].layout, { x: 0, y: 336, w: 12, h: 320 });
  assert.ok(fixed.widgets.every(item => item.color === 'primary' && item.axis && item.legend));
  assert.equal(fixed.widgets[0].yColumn, chart.yColumn);
  assert.equal(getDashboardError(fixed, [run]), '');
  assert.deepEqual(normalizeFixedDashboard(fixed, mission, run, [run]), fixed);
});

test('removed saved chart types fall back safely and retain saved axes', () => {
  const saved = { ...run, chartSettings: { chartType: 'scatter', xColumn: '2', yColumn: '1' } };
  const widget = createFixedResultWidget(saved);
  assert.equal(widget.type, 'bar');
  assert.equal(widget.xColumn, '2');
  assert.equal(widget.yColumn, '1');
  assert.equal(createFixedResultWidget({ ...run, analysisType: 'query' }).type, 'table');
  const text = { ...run, result: { columns: ['지역'], rows: [['A']] } };
  assert.equal(createFixedResultWidget(text, 'stat').statistic, 'rows');
  assert.ok(
    getFixedChartTypeOptions(text)
      .filter(item => !['stat', 'table'].includes(item.value))
      .every(item => item.disabled)
  );
  assert.ok(!getFixedChartTypeOptions(run).some(item => item.value === 'text'));
});

test('reordering stays within a region and respects its boundaries', () => {
  const widgets = ['bar', 'stat', 'table', 'line', 'pie'].map(type =>
    createFixedResultWidget(run, type)
  );
  const source = normalizeFixedDashboard({ title: mission.title, widgets }, mission, run, [run]);
  const before = structuredClone(source);
  const moved = moveFixedDashboardWidget(source, widgets[3].id, -1);
  assert.deepEqual(source, before);
  assert.deepEqual(
    getFixedDashboardRegions(moved.widgets).map(region => region.items.map(item => item.widget.id)),
    [[widgets[1].id], [widgets[3].id, widgets[0].id, widgets[4].id], [widgets[2].id]]
  );
  assert.equal(moveFixedDashboardWidget(source, widgets[0].id, -1), source);
  assert.equal(moveFixedDashboardWidget(source, widgets[4].id, 1), source);
  assert.equal(moveFixedDashboardWidget(source, widgets[1].id, 1), source);
  assert.equal(moveFixedDashboardWidget(source, widgets[2].id, -1), source);
  assert.equal(moveFixedDashboardWidget(source, 'missing', 1), source);
  // Membership also governs legacy drafts whose groups are interleaved.
  const interleaved = { title: mission.title, widgets };
  assert.equal(
    moveFixedDashboardWidget(interleaved, widgets[0].id, 1).widgets[1].id,
    widgets[3].id
  );
});

test('automatic titles follow axes, representation and statistic while custom titles survive changes', () => {
  const widget = createFixedResultWidget(run, 'bar');
  assert.equal(widget.title, '지역별 인구 비교');
  const pie = updateFixedWidget(widget, { type: 'pie', yColumn: '2' }, run);
  assert.equal(pie.title, '지역별 세대 비중');
  assert.equal(updateFixedWidget(pie, { type: 'stat', statistic: 'avg' }, run).title, '세대 평균');
  const custom = updateFixedWidget(pie, { titleMode: 'custom', title: '직접 작성한 제목' }, run);
  const changed = updateFixedWidget(custom, { type: 'line' }, run);
  assert.equal(changed.title, '직접 작성한 제목');
  const normalized = normalizeFixedDashboard(
    { title: mission.title, widgets: [changed] },
    mission,
    run,
    [run]
  );
  assert.equal(normalized.widgets[0].title, '직접 작성한 제목');
  assert.equal(updateFixedWidget(changed, { titleMode: 'auto' }, run).title, '지역별 세대 추이');
});

test('regions are hidden when empty and widths depend on counts', () => {
  assert.deepEqual(getFixedDashboardRegions([]), []);
  const expectedSummaries = [[12], [6, 6], [4, 4, 4], [3, 3, 3, 3], [3, 3, 3, 3, 3]];
  const expectedGraphs = [[12], [6, 6], [6, 6, 12], [6, 6, 6, 6], [6, 6, 6, 6, 12]];
  for (let count = 1; count <= 5; count++) {
    for (const [type, expected, height] of [
      ['stat', expectedSummaries, 112],
      ['bar', expectedGraphs, 320],
    ]) {
      const widgets = Array.from({ length: count }, () => createFixedResultWidget(run, type));
      const regions = getFixedDashboardRegions(widgets);
      assert.equal(regions.length, 1);
      assert.deepEqual(
        regions[0].items.map(item => item.width),
        expected[count - 1]
      );
      assert.ok(regions[0].items.every(item => item.height === height));
    }
  }
  const tables = getFixedDashboardRegions([
    createFixedResultWidget(run, 'table'),
    createFixedResultWidget(run, 'table'),
  ]);
  assert.deepEqual(
    tables[0].items.map(item => item.width),
    [12, 12]
  );
});

test('adding, deleting and changing types recomputes groups and row widths', () => {
  const widgets = ['bar', 'stat', 'line', 'table', 'pie'].map(type =>
    createFixedResultWidget(run, type)
  );
  const normalize = items =>
    normalizeFixedDashboard({ title: mission.title, widgets: items }, mission, run, [run]);
  const initial = normalize(widgets);
  assert.deepEqual(
    initial.widgets.map(widget => widget.type),
    ['stat', 'bar', 'line', 'pie', 'table']
  );
  assert.deepEqual(
    initial.widgets.map(widget => widget.layout),
    [
      { x: 0, y: 0, w: 12, h: 112 },
      { x: 0, y: 128, w: 6, h: 320 },
      { x: 6, y: 128, w: 6, h: 320 },
      { x: 0, y: 464, w: 12, h: 320 },
      { x: 0, y: 800, w: 12, h: 320 },
    ]
  );
  const withoutStat = normalize(initial.widgets.filter(widget => widget.type !== 'stat'));
  assert.equal(withoutStat.widgets[0].layout.y, 0);
  const oneGraph = normalize(
    initial.widgets.filter(widget => !['line', 'pie'].includes(widget.type))
  );
  assert.equal(oneGraph.widgets.find(widget => widget.type === 'bar').layout.w, 12);
  const converted = normalize(
    initial.widgets.map(widget => (widget.type === 'pie' ? { ...widget, type: 'stat' } : widget))
  );
  assert.deepEqual(
    converted.widgets.slice(0, 2).map(widget => widget.layout.w),
    [6, 6]
  );
  assert.deepEqual(normalize(initial.widgets), initial);
});

test('pie categories are trimmed, aggregated and retain totals without mutating source', () => {
  const source = {
    ...run,
    result: {
      columns: run.result.columns,
      rows: [
        ['A', 100, 1],
        [' A ', 50, 2],
        ['B', 25, 1],
        ['B', -10, 0],
        ['B', null, 0],
        ['', 5, 0],
        [null, 10, 0],
        ['C', '표시 제한', 0],
      ],
    },
  };
  const before = structuredClone(source);
  const widget = createFixedResultWidget(source, 'pie');
  const points = getDashboardPoints(widget, source);
  assert.deepEqual(
    points.map(({ label, value }) => ({ label, value })),
    [
      { label: 'A', value: 150 },
      { label: 'B', value: 25 },
      { label: '빈 값', value: 15 },
    ]
  );
  assert.equal(
    points.reduce((sum, point) => sum + point.value, 0),
    190
  );
  assert.deepEqual(source, before);
  assert.equal(getDashboardPoints({ ...widget, type: 'bar' }, source).length, 6);
});

test('legacy dashboard widgets use a supported type without mutating their submitted snapshot', () => {
  const unsupported = { ...createFixedResultWidget(run, 'bar'), type: 'scatter' };
  const original = { title: mission.title, widgets: [unsupported] };
  const before = structuredClone(original);
  const normalized = normalizeFixedDashboard(original, mission, run, [run]);
  assert.equal(normalized.widgets[0].type, 'bar');
  assert.deepEqual(original, before);
  assert.ok(!getFixedChartTypeOptions(run).some(option => option.value === 'scatter'));
});
