import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Dot,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  formatAnalysisValue,
  getAnalysisChartSeries,
  getAnalysisDefaultAxes,
  getAnalysisNumericColumns,
  getAnalysisResultTable,
  MAX_ANALYSIS_CHART_POINTS,
} from './missionAnalysisResultData';

const tick = { fill: 'var(--color-muted)', fontSize: 12 };
const compact = value =>
  Number(value).toLocaleString('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });
const tooltipStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  color: 'var(--color-text)',
};
function OutlierDot({ cx, cy, payload }) {
  return (
    <Dot
      cx={cx}
      cy={cy}
      r={payload?.outlier ? 4 : 2}
      fill={payload?.outlier ? 'var(--color-deep-blue)' : 'var(--color-primary)'}
      stroke="var(--color-surface)"
      strokeWidth={1}
    />
  );
}
export default function MissionAnalysisChart({ run }) {
  const table = getAnalysisResultTable(run);
  const [axes, setAxes] = useState(() => getAnalysisDefaultAxes(run));
  const numeric = getAnalysisNumericColumns(table);
  const special = run.result.chart;
  const scatter = run.method !== 'sql' && run.analysisType === 'correlation';
  const outlier = run.method !== 'sql' && run.analysisType === 'outlier';
  const regional = run.method !== 'sql' && run.analysisType === 'regional';
  const generic = getAnalysisChartSeries(run, axes);
  const points = special?.points ?? generic.points;
  const omitted = special
    ? Math.max(0, special.totalPoints - special.points.length)
    : generic.omitted;
  const yLabel = special?.yLabel ?? table.columns[Number(axes.yColumn)];
  const xLabel =
    special?.xLabel ?? (axes.xColumn === 'row' ? '행' : table.columns[Number(axes.xColumn)]);
  const line =
    (run.method !== 'sql' && run.analysisType === 'trend') || special?.kind === 'outlier';
  if (scatter && special?.kind !== 'scatter')
    return (
      <p role="status" className="p-8 text-center text-sm text-muted">
        산점도를 표시하려면 현재 조건으로 분석을 다시 실행해 주세요.
      </p>
    );
  if (!points.length)
    return (
      <p role="status" className="p-8 text-center text-sm text-muted">
        차트로 표시할 수 있는 수치형 결과가 없습니다.
      </p>
    );
  const common = {
    margin: { top: 16, right: 24, bottom: 32, left: 8 },
    accessibilityLayer: true,
    title: `${run.targetName} 분석 결과 차트`,
  };
  const grid = (
    <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
  );
  const tooltip = (
    <Tooltip
      contentStyle={tooltipStyle}
      itemStyle={{ color: 'var(--color-text)' }}
      labelStyle={{ color: 'var(--color-muted)' }}
      formatter={formatAnalysisValue}
      cursor={{ stroke: 'var(--color-disabled)' }}
      isAnimationActive={false}
    />
  );
  const xAxis = (
    <XAxis
      dataKey="label"
      tick={tick}
      tickLine={false}
      axisLine={{ stroke: 'var(--color-border)' }}
      minTickGap={24}
      label={{ value: xLabel, position: 'bottom', fill: 'var(--color-muted)', fontSize: 12 }}
    />
  );
  const yAxis = (
    <YAxis tick={tick} tickFormatter={compact} tickLine={false} axisLine={false} width={64} />
  );
  return (
    <div className="space-y-4">
      {!special && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs text-muted">{regional ? '지역 기준' : '가로축'}</p>
            <CustomDropdown
              ariaLabel={regional ? '차트 지역 기준' : '차트 가로축'}
              value={axes.xColumn}
              options={[
                { value: 'row', label: '행' },
                ...table.columns.map((column, index) => ({ value: String(index), label: column })),
              ]}
              onChange={xColumn => setAxes({ ...axes, xColumn })}
            />
          </div>
          <div className="space-y-2">
            <p className="text-xs text-muted">분석 지표</p>
            <CustomDropdown
              ariaLabel="차트 분석 지표"
              value={axes.yColumn}
              options={numeric}
              onChange={yColumn => setAxes({ ...axes, yColumn })}
            />
          </div>
        </div>
      )}
      <p className="text-sm font-medium text-text">{scatter ? `${xLabel} · ${yLabel}` : yLabel}</p>
      <div
        className="min-w-0 w-full rounded-xl border border-border bg-surface py-3"
        style={{ height: regional ? Math.max(320, points.length * 48 + 32) : 320 }}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {scatter ? (
            <ScatterChart {...common}>
              {grid}
              <XAxis
                type="number"
                dataKey="x"
                name={xLabel}
                tick={tick}
                tickFormatter={compact}
                tickLine={false}
                label={{
                  value: xLabel,
                  position: 'bottom',
                  fill: 'var(--color-muted)',
                  fontSize: 12,
                }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={yLabel}
                tick={tick}
                tickFormatter={compact}
                width={64}
                tickLine={false}
              />
              {tooltip}
              <Scatter
                data={points}
                name={yLabel}
                fill="var(--color-primary)"
                isAnimationActive={false}
              />
            </ScatterChart>
          ) : line ? (
            <LineChart {...common} data={points}>
              {grid}
              {xAxis}
              {yAxis}
              {tooltip}
              {special?.bounds?.map((value, index) => (
                <ReferenceLine
                  key={index}
                  y={value}
                  stroke="var(--color-muted)"
                  strokeDasharray="5 5"
                  ifOverflow="extendDomain"
                />
              ))}
              <Line
                dataKey="value"
                name={yLabel}
                stroke="var(--color-primary)"
                strokeWidth={2}
                dot={outlier ? <OutlierDot /> : { r: 3, fill: 'var(--color-primary)' }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          ) : regional ? (
            <BarChart
              {...common}
              data={points}
              layout="vertical"
              margin={{ top: 12, right: 56, bottom: 12, left: 8 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="label"
                tick={tick}
                tickLine={false}
                axisLine={false}
                width={90}
                interval={0}
              />
              {tooltip}
              <Bar
                dataKey="value"
                name={yLabel}
                fill="var(--color-light-blue)"
                background={{ fill: 'var(--color-background)' }}
                barSize={20}
                radius={[0, 4, 4, 0]}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="value"
                  position="right"
                  fill="var(--color-text)"
                  fontSize={12}
                  formatter={formatAnalysisValue}
                />
              </Bar>
            </BarChart>
          ) : (
            <BarChart {...common} data={points}>
              {grid}
              {xAxis}
              {yAxis}
              {tooltip}
              <Bar
                dataKey="value"
                name={yLabel}
                fill="var(--color-light-blue)"
                maxBarSize={72}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      {outlier && (
        <p className="text-xs leading-5 text-muted">
          {special
            ? '진한 점은 이상값 후보입니다. 점선은 선택한 탐색 기준의 경계입니다.'
            : '이 차트에는 저장된 이상값 후보만 표시됩니다.'}
        </p>
      )}
      {omitted > 0 && (
        <p role="status" className="text-xs text-muted">
          {special
            ? `차트는 유효한 값 ${special.totalPoints.toLocaleString()}개 중 앞의 ${MAX_ANALYSIS_CHART_POINTS}개만 표시합니다.`
            : `차트에는 앞의 ${MAX_ANALYSIS_CHART_POINTS}개 항목을 표시합니다. 나머지 ${omitted.toLocaleString()}개 항목은 데이터 탭에서 확인해 주세요.`}
        </p>
      )}
    </div>
  );
}
