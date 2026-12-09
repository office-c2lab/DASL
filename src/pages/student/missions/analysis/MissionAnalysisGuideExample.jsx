import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  analysisGuideCorrelation,
  analysisGuideDistribution,
  analysisGuideRegions,
  analysisGuideTrend,
} from './missionAnalysisGuide';

const tick = { fill: 'var(--color-muted)', fontSize: 11 };
const margin = { top: 20, right: 16, bottom: 8, left: 0 };
const compact = value =>
  Number(value).toLocaleString('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });

function OutlierBoxPlot() {
  return (
    <div
      role="img"
      aria-label="사분위수 Q1과 Q3 사이의 상자, 중앙값, 수염과 그 밖에 있는 두 이상값 후보를 표시한 예시"
      className="relative mx-auto h-48 w-full max-w-lg text-xs text-muted"
    >
      <div className="absolute top-20 left-[12%] h-px w-[56%] bg-muted" />
      <div className="absolute top-16 left-[12%] h-8 border-l-2 border-muted" />
      <div className="absolute top-16 left-[68%] h-8 border-l-2 border-muted" />
      <div className="absolute top-12 left-[28%] h-16 w-[24%] rounded border-2 border-primary bg-soft-blue">
        <div className="absolute inset-y-0 left-1/2 border-l-2 border-primary" />
      </div>
      <span className="absolute top-[7.25rem] left-[28%]">Q1</span>
      <span className="absolute top-[7.25rem] left-[49%]">Q3</span>
      <span className="absolute top-8 right-[4%] text-primary">이상값 후보</span>
      {[82, 90].map(position => (
        <span
          key={position}
          className="absolute top-[4.625rem] size-3 rounded-full border-2 border-surface bg-primary"
          style={{ left: `${position}%` }}
        />
      ))}
      <div className="absolute right-[3%] bottom-8 left-[3%] border-t border-border" />
      <span className="absolute bottom-1 left-1/2 -translate-x-1/2">측정값</span>
    </div>
  );
}

export default function MissionAnalysisGuideExample({ type }) {
  if (type === 'query')
    return (
      <table className="w-full text-left text-sm">
        <caption className="sr-only">전체 데이터 조회 예시</caption>
        <thead className="bg-background text-muted">
          <tr>
            <th className="p-2">분류</th>
            <th className="p-2">수량</th>
            <th className="p-2">금액</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['항목 A', 2, 100],
            ['항목 B', 3, 150],
            ['항목 A', 1, 50],
          ].map((row, index) => (
            <tr key={index} className="border-b border-border">
              {row.map((value, column) => (
                <td key={column} className="p-2">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (type === 'basic')
    return (
      <dl className="grid grid-cols-2 gap-2">
        {[
          ['금액 합계', '12,450'],
          ['평균 금액', '830'],
          ['최솟값', '120'],
          ['최댓값', '2,400'],
        ].map(([label, value]) => (
          <div key={label} className="space-y-1 rounded-lg bg-background p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-lg font-semibold text-text tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    );
  if (type === 'outlier') return <OutlierBoxPlot />;
  return (
    <div className="h-56 min-w-0 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {type === 'distribution' ? (
          <BarChart
            data={analysisGuideDistribution}
            margin={margin}
            accessibilityLayer
            title="점수 구간별 빈도 예시"
          >
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
            <XAxis
              dataKey="range"
              tick={tick}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-border)' }}
              minTickGap={4}
            />
            <YAxis width={32} tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
            <Bar
              dataKey="count"
              name="빈도"
              fill="var(--color-light-blue)"
              isAnimationActive={false}
            >
              <LabelList dataKey="count" position="top" fill="var(--color-text)" fontSize={12} />
            </Bar>
          </BarChart>
        ) : type === 'trend' ? (
          <AreaChart
            data={analysisGuideTrend}
            margin={margin}
            accessibilityLayer
            title="연도별 수량 변화 예시"
          >
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
            <XAxis dataKey="year" tick={tick} tickLine={false} axisLine={false} />
            <YAxis
              width={40}
              tick={tick}
              tickLine={false}
              axisLine={false}
              tickFormatter={compact}
              domain={['dataMin - 6000', 'dataMax + 6000']}
            />
            <Area
              dataKey="quantity"
              name="수량"
              type="linear"
              stroke="var(--color-primary)"
              strokeWidth={2}
              fill="var(--color-soft-blue)"
              dot={{
                r: 4,
                fill: 'var(--color-primary)',
                stroke: 'var(--color-surface)',
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          </AreaChart>
        ) : type === 'regional' ? (
          <BarChart
            data={analysisGuideRegions}
            layout="vertical"
            margin={{ top: 8, right: 24, bottom: 8, left: 0 }}
            accessibilityLayer
            title="지역별 평균 측정값 비교 예시"
          >
            <XAxis type="number" hide domain={[0, 35]} />
            <YAxis
              type="category"
              dataKey="region"
              width={55}
              tick={tick}
              tickLine={false}
              axisLine={false}
            />
            <Bar
              dataKey="value"
              name="평균 측정값"
              fill="var(--color-light-blue)"
              background={{ fill: 'var(--color-background)' }}
              radius={[0, 5, 5, 0]}
              barSize={20}
              isAnimationActive={false}
            >
              <LabelList dataKey="value" position="right" fill="var(--color-text)" fontSize={12} />
            </Bar>
          </BarChart>
        ) : (
          <ScatterChart
            margin={{ top: 12, right: 16, bottom: 26, left: 8 }}
            accessibilityLayer
            title="지표 A와 지표 B 관계 예시"
          >
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 4" />
            <XAxis
              type="number"
              dataKey="x"
              name="지표 A"
              tick={tick}
              tickLine={false}
              tickFormatter={compact}
              axisLine={{ stroke: 'var(--color-disabled)' }}
              label={{
                value: '지표 A',
                position: 'bottom',
                fill: 'var(--color-muted)',
                fontSize: 12,
              }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="지표 B"
              tick={tick}
              tickLine={false}
              width={45}
              axisLine={{ stroke: 'var(--color-disabled)' }}
              label={{
                value: '지표 B',
                angle: -90,
                position: 'insideLeft',
                fill: 'var(--color-muted)',
                fontSize: 12,
              }}
            />
            <Scatter
              data={analysisGuideCorrelation}
              name="관측값"
              fill="var(--color-light-blue)"
              line={{ stroke: 'var(--color-light-blue)', strokeDasharray: '5 5' }}
              lineType="fitting"
              isAnimationActive={false}
            />
          </ScatterChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
