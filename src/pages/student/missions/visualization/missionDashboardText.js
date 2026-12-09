import {
  getDashboardLayout,
  getDashboardTextRows,
  hasDashboardAutoHeight,
} from './missionDashboard.js';

export const dashboardTextContent = widget =>
  widget.text || (widget.type === 'text' ? '분석 결과에 대한 설명을 작성할 수 있습니다.' : '');
export const dashboardTextClassName = widget =>
  `${hasDashboardAutoHeight(widget) ? '' : 'max-h-full overflow-auto'} ${widget.type === 'heading' ? 'text-xl font-semibold text-text' : 'text-sm text-muted'} leading-6 break-words whitespace-pre-wrap`;

// Measure at the grid's actual content width, without a constrained widget height.
export function fitDashboardTextWidgets(dashboard, canvasWidth, host) {
  if (!host || canvasWidth <= 0 || !dashboard.widgets.some(hasDashboardAutoHeight))
    return dashboard;
  const measure = host.ownerDocument.createElement('div');
  Object.assign(measure.style, {
    position: 'fixed',
    visibility: 'hidden',
    pointerEvents: 'none',
    top: '0',
    left: '0',
  });
  host.append(measure);
  const layout = getDashboardLayout(dashboard);
  try {
    return {
      ...dashboard,
      widgets: dashboard.widgets.map(widget => {
        if (!hasDashboardAutoHeight(widget)) return widget;
        const item = layout.find(item => item.i === widget.id);
        const element = host.ownerDocument.createElement(widget.type === 'heading' ? 'h3' : 'p');
        element.className = dashboardTextClassName(widget);
        element.textContent = dashboardTextContent(widget);
        element.style.width = `${Math.max(1, Math.round(((canvasWidth - 132) / 12) * item.w + 12 * (item.w - 1)) - 34)}px`;
        measure.append(element);
        const h = getDashboardTextRows(element.scrollHeight);
        element.remove();
        return { ...widget, layout: { x: item.x, y: item.y, w: item.w, h } };
      }),
    };
  } finally {
    measure.remove();
  }
}
