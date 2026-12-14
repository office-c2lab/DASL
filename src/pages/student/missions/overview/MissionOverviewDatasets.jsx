import { Database } from 'lucide-react';

export default function MissionOverviewDatasets({ datasets }) {
  return (
    <section
      aria-labelledby="mission-datasets-title"
      className="min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 id="mission-datasets-title" className="text-base font-semibold text-text sm:text-lg">
          활용 데이터셋
        </h2>
        <span className="shrink-0 text-sm font-medium text-muted tabular-nums">
          {datasets.length}개
        </span>
      </header>
      {datasets.length ? (
        <ul className="mt-5 divide-y divide-border">
          {datasets.map(dataset => (
            <li key={dataset.id} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-primary">
                <Database size={18} aria-hidden="true" />
              </span>
              <h3 className="min-w-0 text-[15px] font-medium leading-6 break-keep text-text">
                {dataset.name}
              </h3>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">배정된 데이터셋이 없습니다.</p>
      )}
    </section>
  );
}
