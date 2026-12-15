import { v4 as uuidv4 } from 'uuid';
import {
  getAnalysisDefaultAxes,
  getAnalysisNumericColumns,
  getAnalysisResultTable,
} from '../analysis/missionAnalysisResultData.js';
import { parseProfilingNumber } from '../../../../services/profiling/profilingTypes.js';
import { SUPPRESSED_ANALYSIS_CELL } from '../analysis/analysisPrivacy.js';

export const dashboardWidgetTypes = [
  { value: 'bar', label: '막대그래프' },
  { value: 'horizontal', label: '가로 막대그래프' },
  { value: 'line', label: '선그래프' },
  { value: 'pie', label: '원형그래프' },
  { value: 'table', label: '데이터 테이블' },
  { value: 'stat', label: '통계 지표' },
  { value: 'text', label: '텍스트' },
];
export const dashboardColors = ['primary', 'deep-blue', 'light-blue', 'muted', 'navy'];
export const dashboardComponents = [
  { type: 'heading', label: '제목', description: '분석 영역의 제목', w: 12, h: 2 },
  { type: 'text', label: '텍스트', description: '설명 및 주요 시사점', w: 12, h: 2 },
  { type: 'divider', label: '구분선', description: '콘텐츠 영역 구분', w: 12, h: 2 },
];
export const isDashboardComponent = type =>
  dashboardComponents.some(component => component.type === type);
export const hasDashboardAutoHeight = widget =>
  ['heading', 'text'].includes(widget.type) && widget.autoHeight !== false;
export const getDashboardTextRows = contentHeight =>
  Math.max(2, Math.ceil(((Number.isFinite(contentHeight) ? contentHeight : 24) + 46) / 36));
export const DASHBOARD_RESULT_DRAG_TYPE = 'application/x-dasl-analysis-result';
export const DASHBOARD_DROP_ITEM_ID = '__dasl-analysis-drop__';
export const getDashboardRunTitle = run =>
  run.resultName ||
  (run.method && run.method !== 'basic'
    ? '분석 결과'
    : ({
        query: '데이터 조회',
        basic: '기본 집계',
        distribution: '데이터 분포',
        trend: '기간별 추이',
        regional: '지역별 비교 및 격차',
        outlier: '이상값 탐색',
      }[run.analysisType] ?? '분석 결과'));
export function getDashboardWidgetType(type) {
  return dashboardWidgetTypes.some(option => option.value === type) || isDashboardComponent(type)
    ? type
    : 'bar';
}
export function createDashboardWidget(type, run) {
  type = getDashboardWidgetType(type);
  const table = getAnalysisResultTable(run);
  const axes = getAnalysisDefaultAxes(run);
  const numeric = getAnalysisNumericColumns(table);
  const y = numeric.find(option => !/연도|년도|year/i.test(option.label))?.value ?? axes.yColumn;
  return {
    id: uuidv4(),
    type,
    runId: run.id,
    title:
      type === 'text' ? '주요 시사점' : type === 'stat' ? '통계 지표' : getDashboardRunTitle(run),
    xColumn: axes.xColumn,
    yColumn: y,
    color: 'primary',
    legend: true,
    axis: true,
    width: type === 'stat' ? 'half' : 'full',
    layout: {
      x: 0,
      y: 0,
      w: type === 'stat' ? 4 : 12,
      h: type === 'stat' || type === 'text' ? 3 : 9,
    },
    statistic: 'sum',
    text: '',
  };
}
export function getDashboardLayout(dashboard) {
  let bottom = 0;
  return dashboard.widgets.map(widget => {
    const minH = ['divider', 'text', 'heading'].includes(widget.type)
      ? 2
      : widget.type === 'stat'
        ? 3
        : 7;
    const source = widget.layout ?? {
      x: 0,
      y: bottom,
      w: widget.width === 'half' ? 6 : 12,
      h: minH + 2,
    };
    const w = Math.max(3, Math.min(12, Number.isFinite(source.w) ? Math.round(source.w) : 12));
    const item = {
      i: widget.id,
      x: Math.max(0, Math.min(12 - w, Number.isFinite(source.x) ? Math.round(source.x) : 0)),
      y: Math.max(0, Number.isFinite(source.y) ? Math.round(source.y) : bottom),
      w,
      h: Math.max(minH, Number.isFinite(source.h) ? Math.round(source.h) : minH + 2),
      minW: 3,
      minH,
    };
    bottom = Math.max(bottom, item.y + item.h);
    return item;
  });
}
export function applyDashboardLayout(dashboard, layout) {
  return {
    ...dashboard,
    widgets: dashboard.widgets.map(widget => {
      const item = layout.find(item => item.i === widget.id);
      return item ? { ...widget, layout: { x: item.x, y: item.y, w: item.w, h: item.h } } : widget;
    }),
  };
}
export function createDashboard(mission, run) {
  return {
    ...(run.sourceSnapshot?.datasetId ? { datasetId: run.sourceSnapshot.datasetId } : {}),
    title: mission.title,
    subtitle: run.targetName,
    widgets: [],
  };
}

export function dashboardUsesDataset(saved, datasetId) {
  return Boolean(
    datasetId &&
    saved &&
    (saved.datasetId === datasetId ||
      saved.dashboard?.datasetId === datasetId ||
      saved.runs?.length) &&
    (saved.runs ?? []).every(run => run.sourceSnapshot?.datasetId === datasetId)
  );
}
export function getDashboardResultDropSpec(run) {
  const type =
    (run.method && run.method !== 'basic') || run.analysisType === 'query'
      ? 'table'
      : run.analysisType === 'trend'
        ? 'line'
        : run.analysisType === 'regional'
          ? 'horizontal'
          : 'bar';
  return { type, w: type === 'table' ? 12 : 6, h: 9 };
}
export function insertDashboardResult(
  dashboard,
  run,
  position,
  layout = getDashboardLayout(dashboard)
) {
  const spec = getDashboardResultDropSpec(run);
  const widget = createDashboardWidget(spec.type, run);
  const bottom = getDashboardLayout(dashboard).reduce(
    (value, item) => Math.max(value, item.y + item.h),
    0
  );
  widget.layout = {
    x: position?.x ?? 0,
    y: position?.y ?? bottom,
    w: position?.w ?? spec.w,
    h: position?.h ?? spec.h,
  };
  const current = applyDashboardLayout(dashboard, layout);
  const next = { ...current, widgets: [...current.widgets, widget] };
  return applyDashboardLayout(next, getDashboardLayout(next));
}
export function insertDashboardComponent(
  dashboard,
  type,
  position,
  layout = getDashboardLayout(dashboard)
) {
  const component = dashboardComponents.find(item => item.type === type);
  if (!component) return dashboard;
  const bottom = getDashboardLayout(dashboard).reduce(
    (value, item) => Math.max(value, item.y + item.h),
    0
  );
  const widget = {
    id: uuidv4(),
    type,
    autoHeight: type === 'heading' || type === 'text',
    title: component.label,
    text: type === 'heading' ? '분석 영역의 제목' : '',
    width: 'full',
    layout: {
      x: position?.x ?? 0,
      y: position?.y ?? bottom,
      w: position?.w ?? component.w,
      h: position?.h ?? component.h,
    },
  };
  const current = applyDashboardLayout(dashboard, layout);
  const next = { ...current, widgets: [...current.widgets, widget] };
  return applyDashboardLayout(next, getDashboardLayout(next));
}
const numericValue = value =>
  value === SUPPRESSED_ANALYSIS_CELL ||
  value === null ||
  value === undefined ||
  String(value).trim() === ''
    ? null
    : parseProfilingNumber(value);
export function getDashboardPoints(widget, run) {
  const table = getAnalysisResultTable(run);
  const points = table.rows.flatMap((row, index) => {
    const value = numericValue(row[Number(widget.yColumn)]);
    const x = widget.xColumn === 'row' ? index + 1 : row[Number(widget.xColumn)];
    if (value === null || (widget.type === 'pie' && value < 0)) return [];
    const numericX = numericValue(x);
    return [{ label: String(x ?? '빈 값'), value, x: numericX }];
  });
  if (widget.type !== 'pie') return points;
  const categories = new Map();
  for (const point of points) {
    const label = point.label.trim() || '빈 값';
    const existing = categories.get(label);
    if (existing) existing.value += point.value;
    else categories.set(label, { ...point, label });
  }
  return [...categories.values()];
}
export function getDashboardStatistic(widget, run) {
  const table = getAnalysisResultTable(run);
  if (widget.statistic === 'rows') return table.rows.length;
  const values = table.rows
    .map(row => numericValue(row[Number(widget.yColumn)]))
    .filter(value => value !== null);
  if (!values.length) return null;
  if (widget.statistic === 'min') return values.reduce((a, b) => Math.min(a, b));
  if (widget.statistic === 'max') return values.reduce((a, b) => Math.max(a, b));
  const sum = values.reduce((a, b) => a + b, 0);
  const result =
    widget.statistic === 'avg' ? values.reduce((a, b) => a + b / values.length, 0) : sum;
  return Number.isFinite(result) ? result : null;
}
export function getDashboardError(dashboard, runs = []) {
  if (typeof dashboard?.title !== 'string' || !dashboard.title.trim())
    return '대시보드 제목을 입력해 주세요.';
  if (!Array.isArray(dashboard.widgets) || !dashboard.widgets.length)
    return '위젯을 하나 이상 추가해 주세요.';
  for (const widget of dashboard.widgets) {
    if (!widget || typeof widget !== 'object') return '위젯 설정을 확인해 주세요.';
    if (isDashboardComponent(widget.type)) {
      if (widget.type === 'heading' && (typeof widget.text !== 'string' || !widget.text.trim()))
        return '제목 내용을 입력해 주세요.';
      continue;
    }
    if (typeof widget.title !== 'string' || !widget.title.trim())
      return '위젯 제목을 입력해 주세요.';
    const run = runs.find(item => item.id === widget.runId);
    if (!run) return '위젯의 분석 결과를 다시 선택해 주세요.';
    if (widget.type === 'table') continue;
    const table = getAnalysisResultTable(run);
    if (widget.type === 'stat' && widget.statistic === 'rows') continue;
    if (!getAnalysisNumericColumns(table).some(option => option.value === widget.yColumn))
      return '위젯의 수치형 지표를 선택해 주세요.';
    if (
      widget.type !== 'stat' &&
      widget.xColumn !== 'row' &&
      !table.columns[Number(widget.xColumn)]
    )
      return '위젯의 X축을 선택해 주세요.';
    if (widget.type !== 'stat' && !getDashboardPoints(widget, run).length)
      return '위젯에 표시할 수 있는 값이 없습니다. 축과 차트 유형을 확인해 주세요.';
  }
  return '';
}
