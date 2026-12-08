import { profilingChecks } from './missionProfiling';

export default function MissionQualityScope({ columns, checks }) {
  return (
    <div className="space-y-4">
      {[
        {
          title: '분석 대상 컬럼',
          values: columns.map(column => ({ value: column, label: column })),
        },
        {
          title: '품질 점검 항목',
          values: profilingChecks.filter(check => checks.includes(check.value)),
        },
      ].map((group, index) => (
        <section
          key={group.title}
          aria-label={group.title}
          className={index ? 'border-t border-border pt-4' : ''}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium text-text">{group.title}</h3>
            <span className="text-xs text-muted tabular-nums">{group.values.length}개</span>
          </div>
          <ul className="flex flex-wrap gap-2">
            {group.values.map(item => (
              <li
                key={item.value}
                className="max-w-full rounded-lg bg-background px-2.5 py-1.5 text-xs leading-5 break-words text-muted"
              >
                {item.label}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
