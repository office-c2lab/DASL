import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-xl border border-border bg-surface px-4 py-3 text-xs shadow-lg shadow-navy/5">
      <p className="mb-3 font-medium text-muted">{label ?? payload[0].name}</p>
      <div className="space-y-2">
        {payload.map(item => (
          <p key={item.dataKey ?? item.name} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-2 text-muted">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: item.payload.color ?? item.color }}
                aria-hidden="true"
              />
              {item.name}
            </span>
            <span className="font-semibold text-text tabular-nums">
              {Number(item.value).toLocaleString('ko-KR')}
              {item.dataKey === 'value' ? '개' : '명'}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function AccessChart({ data }) {
  const id = useId().replaceAll(':', '');
  const latest = data.at(-1);
  return (
    <div className="min-w-0" role="img" aria-label="학생과 교수자의 일별 접속 현황">
      <div className="mb-5 flex items-center gap-4 sm:gap-6">
        {[
          { label: '학생', value: latest?.students ?? 0, color: 'bg-primary' },
          { label: '교수자', value: latest?.professors ?? 0, color: 'bg-disabled' },
        ].map(item => (
          <div key={item.label} className="flex shrink-0 items-center gap-2">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <span className={`size-2 rounded-full ${item.color}`} aria-hidden="true" />
              {item.label}
            </p>
            <p className="text-lg font-semibold tracking-tight tabular-nums">
              {item.value}
              <span className="ml-1 text-xs font-normal text-muted">명</span>
            </p>
          </div>
        ))}
        <p
          className="ml-auto min-w-0 truncate text-xs text-muted"
          title={`최근일 접속자 · ${latest?.date}`}
        >
          최근일 접속자 · {latest?.date}
        </p>
      </div>
      <div className="h-64 min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={data}
            accessibilityLayer
            margin={{ top: 12, right: 10, left: -22, bottom: 0 }}
          >
            <defs>
              <linearGradient id={`${id}-students`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.18} />
                <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id={`${id}-professors`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-disabled)" stopOpacity={0.12} />
                <stop offset="95%" stopColor="var(--color-disabled)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="2 6" />
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--color-muted)', fontSize: 11 }}
              tickMargin={12}
              height={34}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tickCount={5}
              tick={{ fill: 'var(--color-disabled)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<ChartTooltip />}
              wrapperStyle={{ zIndex: 10 }}
              cursor={{ stroke: 'var(--color-disabled)', strokeDasharray: '3 4' }}
              isAnimationActive={false}
            />
            <Area
              name="학생"
              type="monotone"
              dataKey="students"
              stroke="var(--color-primary)"
              strokeWidth={2.5}
              fill={`url(#${id}-students)`}
              fillOpacity={1}
              dot={false}
              activeDot={{
                r: 5,
                stroke: 'var(--color-surface)',
                strokeWidth: 3,
                fill: 'var(--color-primary)',
              }}
              isAnimationActive={false}
            />
            <Area
              name="교수자"
              type="monotone"
              dataKey="professors"
              stroke="var(--color-disabled)"
              strokeWidth={2}
              fill={`url(#${id}-professors)`}
              fillOpacity={1}
              dot={false}
              activeDot={{
                r: 5,
                stroke: 'var(--color-surface)',
                strokeWidth: 3,
                fill: 'var(--color-disabled)',
              }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SectorChart({ data, total }) {
  const sectors = total
    ? data
    : [{ name: '등록된 데이터셋 없음', value: 1, color: 'var(--color-border)' }];
  return (
    <div
      className="relative mx-auto h-56 w-full max-w-64"
      role="img"
      aria-label={`전체 데이터셋 ${total}개, ${data.map(item => `${item.name} ${item.value}개`).join(', ')}`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart accessibilityLayer>
          <Pie
            data={sectors}
            dataKey="value"
            nameKey="name"
            innerRadius="72%"
            outerRadius="94%"
            startAngle={90}
            endAngle={-270}
            paddingAngle={total ? 4 : 0}
            cornerRadius={5}
            stroke="none"
            isAnimationActive={false}
          >
            {sectors.map(item => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
          {total > 0 && (
            <Tooltip
              content={<ChartTooltip />}
              wrapperStyle={{ zIndex: 10 }}
              isAnimationActive={false}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs text-muted">전체 데이터셋</p>
        <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
          {total.toLocaleString('ko-KR')}
          <span className="ml-1 text-sm font-normal text-muted">개</span>
        </p>
        <p className="mt-2 text-xs text-disabled">{data.length}개 분야</p>
      </div>
    </div>
  );
}
