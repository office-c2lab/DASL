import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function DistributionChart({ data, label }) {
  return (
    <div className="h-72 min-w-0 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={data}
          accessibilityLayer
          title={`${label} 값 분포`}
          margin={{ top: 12, right: 12, bottom: 8, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-border)' }}
            minTickGap={16}
            tickFormatter={value => (value.length > 12 ? `${value.slice(0, 12)}…` : value)}
          />
          <YAxis
            allowDecimals={false}
            width={44}
            tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={value => value.toLocaleString('ko-KR')}
          />
          <Tooltip
            cursor={{ fill: 'var(--color-soft-blue)' }}
            isAnimationActive={false}
            formatter={value => [`${Number(value).toLocaleString('ko-KR')}개`, '빈도']}
            contentStyle={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 12,
              color: 'var(--color-text)',
            }}
            labelStyle={{ color: 'var(--color-text)' }}
            itemStyle={{ color: 'var(--color-text)' }}
          />
          <Bar
            dataKey="count"
            name="빈도"
            fill="var(--color-light-blue)"
            radius={[4, 4, 0, 0]}
            maxBarSize={80}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
