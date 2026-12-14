import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const series = [
  { key: 'submitted', label: '제출 완료', color: 'var(--color-primary)' },
  { key: 'inProgress', label: '진행 중', color: 'var(--color-light-blue)' },
  { key: 'notStarted', label: '미진행', color: 'var(--color-border)' },
];

function MissionTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="max-w-64 rounded-lg border border-border bg-surface p-3 text-xs shadow-lg shadow-navy/5">
      <p className="mb-3 font-medium text-text">{payload[0].payload.title}</p>
      <dl className="space-y-2">
        {payload.map(item => (
          <div key={item.dataKey} className="flex items-center justify-between gap-5">
            <dt className="flex items-center gap-2 text-muted">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </dt>
            <dd className="font-medium tabular-nums">{item.value}건</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ProfessorDashboardCharts({ missions }) {
  return (
    <>
      <ul aria-label="차트 범례" className="mb-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        {series.map(item => (
          <li key={item.key} className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            {item.label}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto">
        <div className="h-60" style={{ minWidth: Math.max(280, missions.length * 62) }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={missions}
              accessibilityLayer
              margin={{ top: 12, right: 8, left: -24, bottom: 0 }}
              barGap={3}
            >
              <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 5" />
              <XAxis
                dataKey="title"
                tickFormatter={title => (title.length > 7 ? `${title.slice(0, 6)}…` : title)}
                tick={{ fill: 'var(--color-muted)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                interval={0}
                dy={7}
                height={32}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, 'auto']}
                tick={{ fill: 'var(--color-disabled)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<MissionTooltip />} cursor={{ fill: 'var(--color-soft-blue)' }} />
              {series.map(item => (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label}
                  fill={item.color}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={18}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <table className="sr-only">
        <caption>미션별 배정 실습 현황</caption>
        <thead>
          <tr>
            <th scope="col">미션</th>
            {series.map(item => (
              <th key={item.key} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {missions.map(mission => (
            <tr key={mission.id}>
              <th scope="row">{mission.title}</th>
              {series.map(item => (
                <td key={item.key}>{mission[item.key]}건</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
