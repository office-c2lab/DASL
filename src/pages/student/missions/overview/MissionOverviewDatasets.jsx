export default function MissionOverviewDatasets({ datasets }) {
  return (
    <section
      aria-labelledby="mission-datasets-title"
      className="min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      <h2 id="mission-datasets-title" className="text-base font-semibold text-text sm:text-lg">
        활용 데이터셋{' '}
        <span className="ml-1 text-sm font-normal text-disabled">{datasets.length}</span>
      </h2>
      {datasets.length ? (
        <ul className="mt-4 divide-y divide-border">
          {datasets.map(dataset => (
            <li
              key={dataset.id}
              className="flex flex-col justify-between gap-3 py-4 last:pb-0 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-text">{dataset.name}</h3>
                </div>
                <p className="mt-1 text-sm leading-6 break-keep text-muted">
                  {dataset.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">배정된 데이터셋이 없습니다.</p>
      )}
    </section>
  );
}
