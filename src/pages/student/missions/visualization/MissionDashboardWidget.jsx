import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLayoutEffect, useRef } from 'react';
import { dashboardTextClassName, dashboardTextContent } from './missionDashboardText';
import { formatAnalysisValue, getAnalysisResultTable } from '../analysis/missionAnalysisResultData';
import {
  dashboardColors,
  getDashboardPoints,
  getDashboardStatistic,
  hasDashboardAutoHeight,
  getDashboardTextRows,
} from './missionDashboard';

const tick = { fill: 'var(--color-muted)', fontSize: 11 };
function DashboardText({ widget, onAutoHeight }) {
  const ref = useRef(null);
  const autoHeight = hasDashboardAutoHeight(widget);
  useLayoutEffect(() => {
    if (!autoHeight || !onAutoHeight) return;
    const element = ref.current;
    const measure = () => onAutoHeight(widget.id, getDashboardTextRows(element.scrollHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [widget.id, widget.text, autoHeight, onAutoHeight]);
  const Tag = widget.type === 'heading' ? 'h3' : 'p';
  return (
    <Tag ref={ref} data-dashboard-text={widget.id} className={dashboardTextClassName(widget)}>
      {dashboardTextContent(widget)}
    </Tag>
  );
}
export default function MissionDashboardWidget({ widget, run, onAutoHeight }) {
  if (['heading', 'text'].includes(widget.type))
    return <DashboardText widget={widget} onAutoHeight={onAutoHeight} />;
  if (widget.type === 'divider')
    return (
      <div className="flex h-full items-center">
        <hr className="w-full border-0 border-t border-border" />
      </div>
    );
  if (!run)
    return <p className="py-8 text-center text-sm text-muted">분석 결과를 선택해 주세요.</p>;
  if (widget.type === 'stat') {
    const value = getDashboardStatistic(widget, run);
    return (
      <p className="text-2xl font-semibold text-text tabular-nums">
        {value === null ? '계산 불가' : formatAnalysisValue(value)}
      </p>
    );
  }
  const table = getAnalysisResultTable(run);
  if (widget.type === 'table')
    return (
      <div
        tabIndex={0}
        aria-label={`${widget.title} 표 스크롤 영역`}
        className="h-full overflow-auto"
      >
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{widget.title}</caption>
          <thead className="sticky top-0 bg-background text-muted">
            <tr>
              {table.columns.map(column => (
                <th key={column} scope="col" className="px-3 py-2 whitespace-nowrap">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index} className="border-b border-border">
                {row.map((value, column) => (
                  <td key={column} className="px-3 py-2 whitespace-nowrap">
                    {formatAnalysisValue(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  const allPoints = getDashboardPoints(widget, run);
  const points = widget.type === 'pie' ? allPoints : allPoints.slice(0, 200);
  if (!points.length)
    return (
      <p className="py-12 text-center text-sm text-muted">
        차트에 표시할 수 있는 값이 없습니다. 축과 차트 유형을 확인해 주세요.
      </p>
    );
  const color = `var(--color-${widget.color})`;
  const yLabel = table.columns[Number(widget.yColumn)];
  const horizontal = widget.type === 'horizontal';
  const tooltip = (
    <Tooltip
      formatter={formatAnalysisValue}
      contentStyle={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 8,
      }}
    />
  );
  const legend = widget.legend ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null;
  const axes = (
    <>
      <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" vertical={false} />
      <XAxis
        hide={!widget.axis}
        dataKey={horizontal ? 'value' : widget.type === 'scatter' ? 'x' : 'label'}
        type={horizontal || widget.type === 'scatter' ? 'number' : 'category'}
        tick={tick}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        hide={!widget.axis}
        dataKey={horizontal ? 'label' : widget.type === 'scatter' ? 'value' : undefined}
        type={horizontal ? 'category' : 'number'}
        tick={tick}
        axisLine={false}
        tickLine={false}
        width={horizontal ? 72 : 48}
      />
    </>
  );
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div role="img" aria-label={`${widget.title} 차트`} className="min-h-0 min-w-0 flex-1">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {widget.type === 'pie' ? (
            <PieChart>
              {tooltip}
              <Pie
                data={points}
                dataKey="value"
                nameKey="label"
                innerRadius="52%"
                outerRadius="78%"
                isAnimationActive={false}
              >
                {points.map((_, index) => (
                  <Cell
                    key={index}
                    fill={`var(--color-${dashboardColors[(dashboardColors.indexOf(widget.color) + index) % dashboardColors.length]})`}
                  />
                ))}
              </Pie>
            </PieChart>
          ) : widget.type === 'line' ? (
            <LineChart data={points} margin={{ top: 16, right: 16, bottom: 8, left: 0 }}>
              {axes}
              {tooltip}
              {legend}
              <Line
                name={yLabel}
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          ) : widget.type === 'scatter' ? (
            <ScatterChart margin={{ top: 16, right: 16, bottom: 8, left: 0 }}>
              {axes}
              {tooltip}
              {legend}
              <Scatter name={yLabel} data={points} fill={color} isAnimationActive={false} />
            </ScatterChart>
          ) : (
            <BarChart
              data={points}
              layout={horizontal ? 'vertical' : 'horizontal'}
              margin={{ top: 16, right: 16, bottom: 8, left: 0 }}
            >
              {axes}
              {tooltip}
              {legend}
              <Bar
                name={yLabel}
                dataKey="value"
                fill={color}
                radius={3}
                isAnimationActive={false}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      {widget.type !== 'pie' && allPoints.length > 200 && (
        <p className="mt-2 text-xs text-muted">차트는 처음 200개 값을 표시합니다.</p>
      )}
      {widget.type === 'pie' && (
        <>
          {widget.legend && (
            <ul
              aria-label="원형그래프 범례"
              className="mt-3 max-h-28 shrink-0 space-y-2 overflow-y-auto overscroll-contain text-xs"
            >
              {points.map((point, index) => (
                <li key={point.label} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: `var(--color-${dashboardColors[(dashboardColors.indexOf(widget.color) + index) % dashboardColors.length]})`,
                    }}
                  />
                  <span className="min-w-0 flex-1 break-words text-muted">{point.label}</span>
                  <span className="shrink-0 text-text tabular-nums">
                    {formatAnalysisValue(point.value)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 shrink-0 text-xs leading-5 text-muted">
            같은 범주는 합산합니다. 음수와 표시 제한 값은 제외합니다.
          </p>
        </>
      )}
    </div>
  );
}
