import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  analysisGuideDistribution,
  analysisGuideRegions,
  analysisGuideTrend,
} from './missionAnalysisGuide';

const tick = { fill: 'var(--color-muted)', fontSize: 11 };
const margin = { top: 20, right: 16, bottom: 8, left: 0 };
const compact = value =>
  Number(value).toLocaleString('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });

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
        ) : (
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
        )}
      </ResponsiveContainer>
    </div>
  );
}
