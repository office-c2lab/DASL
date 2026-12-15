import {
  createDashboard,
  createDashboardWidget,
  dashboardWidgetTypes,
  getDashboardResultDropSpec,
  getDashboardRunTitle,
  isDashboardComponent,
} from './missionDashboard.js';
import {
  getAnalysisChartSettings,
  getAnalysisNumericColumns,
  getAnalysisResultTable,
} from '../analysis/missionAnalysisResultData.js';

export const FIXED_DASHBOARD_DESIGN = 'dasl-fixed-v1';

export function getFixedWidgetRegion(widget) {
  return widget.type === 'stat' ? 'summary' : widget.type === 'table' ? 'table' : 'graph';
}

const spanClasses = {
  3: '@3xl:col-span-3',
  4: '@3xl:col-span-4',
  6: '@3xl:col-span-6',
  12: '@3xl:col-span-12',
};

export function getFixedDashboardRegions(widgets) {
  return ['summary', 'graph', 'table'].flatMap(id => {
    const members = widgets.filter(widget => getFixedWidgetRegion(widget) === id);
    if (!members.length) return [];
    const columns =
      id === 'summary'
        ? Math.min(members.length, 4)
        : id === 'graph'
          ? Math.min(members.length, 2)
          : 1;
    return [
      {
        id,
        items: members.map((widget, index) => {
          const fullLastGraph =
            id === 'graph' && members.length % 2 === 1 && index === members.length - 1;
          const width = fullLastGraph ? 12 : 12 / columns;
          return { widget, width, span: spanClasses[width], height: id === 'summary' ? 112 : 320 };
        }),
      },
    ];
  });
}

function arrangeFixedWidgets(widgets) {
  let y = 0;
  return getFixedDashboardRegions(widgets).flatMap(region => {
    let x = 0;
    const arranged = region.items.map(({ widget, width, height }) => {
      if (x + width > 12) {
        x = 0;
        y += height + 16;
      }
      const next = { ...widget, layout: { x, y, w: width, h: height } };
      x += width;
      return next;
    });
    y += region.items[0].height + 16;
    return arranged;
  });
}

export function getFixedWidgetTitle(widget, run) {
  const table = getAnalysisResultTable(run);
  const x = widget.xColumn === 'row' ? '행 순서' : table.columns[Number(widget.xColumn)];
  const y = table.columns[Number(widget.yColumn)] ?? '분석 값';
  const group = x ? `${x}별 ` : '';
  if (widget.type === 'table') return `${run.resultName || run.targetName || '분석'} 데이터`;
  if (widget.type === 'stat') {
    if (widget.statistic === 'rows') return '분석 결과 행 수';
    return `${y} ${{ sum: '합계', avg: '평균', min: '최솟값', max: '최댓값' }[widget.statistic] ?? '합계'}`;
  }
  if (widget.type === 'scatter') return `${x ?? '가로축'} · ${y} 관계`;
  return `${group}${y} ${{ pie: '비중', line: '추이' }[widget.type] ?? '비교'}`;
}

export function updateFixedWidget(widget, patch, run) {
  const next = { ...widget, ...patch };
  return next.titleMode === 'auto' ? { ...next, title: getFixedWidgetTitle(next, run) } : next;
}

export function getFixedChartTypeOptions(run) {
  const numeric = getAnalysisNumericColumns(getAnalysisResultTable(run));
  return dashboardWidgetTypes
    .filter(option => option.value !== 'text')
    .map(option => ({
      ...option,
      disabled:
        option.value === 'scatter'
          ? numeric.length < 2 && run?.result?.chart?.kind !== 'scatter'
          : !['table', 'stat'].includes(option.value) && !numeric.length,
    }));
}

export function createFixedResultWidget(run, type) {
  const settings = getAnalysisChartSettings(run);
  const chosenType =
    type ?? (run.chartSettings ? settings.chartType : getDashboardResultDropSpec(run).type);
  const widget = createDashboardWidget(chosenType, run);
  const numeric = getAnalysisNumericColumns(getAnalysisResultTable(run));
  const next = {
    ...widget,
    ...(run.chartSettings && !type ? { xColumn: settings.xColumn, yColumn: settings.yColumn } : {}),
    ...(chosenType === 'scatter' && numeric.length >= 2 && (type || !run.chartSettings)
      ? { xColumn: numeric[0].value, yColumn: numeric[1].value }
      : {}),
    ...(chosenType === 'stat' && !numeric.length ? { statistic: 'rows' } : {}),
    color: 'primary',
    axis: true,
    legend: true,
    titleMode: 'auto',
  };
  return updateFixedWidget(next, {}, run);
}

export function normalizeFixedDashboard(existing, mission, run, runs) {
  const dashboard = existing ?? createDashboard(mission, run);
  const description =
    dashboard.description ??
    (dashboard.widgets ?? [])
      .filter(
        widget =>
          ['heading', 'text'].includes(widget.type) &&
          typeof widget.text === 'string' &&
          widget.text.trim() &&
          widget.text.trim() !== dashboard.title
      )
      .map(widget => widget.text)
      .join('\n\n');
  const widgets = (dashboard.widgets ?? [])
    .filter(widget => !isDashboardComponent(widget.type))
    .map((widget, index) => {
      const result = runs.find(item => item.id === widget.runId);
      const automatic =
        widget.titleMode === 'auto' ||
        (!widget.titleMode &&
          (!widget.title?.trim() ||
            widget.title === '통계 지표' ||
            (result && widget.title === getDashboardRunTitle(result))));
      const next = {
        ...widget,
        id: widget.id ?? `fixed:${dashboard.datasetId ?? mission.id}:${index}`,
        title:
          automatic && result
            ? getFixedWidgetTitle(widget, result)
            : typeof widget.title === 'string' && widget.title.trim()
              ? widget.title
              : result
                ? getDashboardRunTitle(result)
                : '분석 결과',
        titleMode: automatic ? 'auto' : 'custom',
        color: 'primary',
        axis: true,
        legend: true,
      };
      return next;
    });
  return {
    ...dashboard,
    design: FIXED_DASHBOARD_DESIGN,
    datasetId: dashboard.datasetId ?? run.sourceSnapshot?.datasetId,
    title:
      typeof dashboard.title === 'string' && dashboard.title.trim()
        ? dashboard.title
        : mission.title,
    subtitle: dashboard.subtitle ?? run.targetName,
    description,
    widgets: arrangeFixedWidgets(widgets),
  };
}

export function moveFixedDashboardWidget(dashboard, id, direction) {
  if (direction !== -1 && direction !== 1) return dashboard;
  const index = dashboard.widgets.findIndex(widget => widget.id === id);
  if (index < 0) return dashboard;
  const region = getFixedWidgetRegion(dashboard.widgets[index]);
  const indices = dashboard.widgets.flatMap((widget, position) =>
    getFixedWidgetRegion(widget) === region ? [position] : []
  );
  const target = indices[indices.indexOf(index) + direction];
  if (target === undefined) return dashboard;
  const widgets = [...dashboard.widgets];
  [widgets[index], widgets[target]] = [widgets[target], widgets[index]];
  return { ...dashboard, widgets: arrangeFixedWidgets(widgets) };
}
