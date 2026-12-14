import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

function DonutTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="min-w-36 rounded-xl border border-border bg-surface px-4 py-3 text-xs shadow-lg shadow-navy/5">
      <p className="mb-3 font-medium text-muted">{item.name}</p>
      <p className="flex items-center justify-between gap-6">
        <span className="flex items-center gap-2 text-muted">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.name}
        </span>
        <span className="font-semibold text-text tabular-nums">
          {item.value.toLocaleString('ko-KR')}
          {unit}
        </span>
      </p>
    </div>
  );
}

export default function DashboardDonutChart({
  data,
  total,
  label,
  unit,
  detail,
  emptyLabel = '데이터 없음',
  ariaLabel,
}) {
  const sectors = total ? data : [{ name: emptyLabel, value: 1, color: 'var(--color-border)' }];
  return (
    <div
      className="relative mx-auto h-56 w-full max-w-64"
      role="img"
      aria-label={
        ariaLabel ??
        `${label} ${total}${unit}, ${data.map(item => `${item.name} ${item.value}${unit}`).join(', ')}`
      }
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
              content={<DonutTooltip unit={unit} />}
              wrapperStyle={{ zIndex: 10 }}
              isAnimationActive={false}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
          {total.toLocaleString('ko-KR')}
          <span className="ml-1 text-sm font-normal text-muted">{unit}</span>
        </p>
        {detail && <p className="mt-2 text-xs text-disabled">{detail}</p>}
      </div>
    </div>
  );
}
