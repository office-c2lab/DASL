import MissionDatasetOriginBadge from '../dataset/MissionDatasetOriginBadge';

export default function MissionOverviewDatasets({ datasets, references = [] }) {
  const allDatasets = [...datasets, ...references];
  return (
    <section
      aria-labelledby="mission-datasets-title"
      className="min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      <h2 id="mission-datasets-title" className="text-base font-semibold text-text sm:text-lg">
        활용 데이터셋{' '}
        <span className="ml-1 text-sm font-normal text-disabled">{allDatasets.length}</span>
      </h2>
      {allDatasets.length ? (
        <ul className="mt-4 divide-y divide-border">
          {allDatasets.map(dataset => (
            <li
              key={dataset.id}
              className="flex flex-col justify-between gap-3 py-4 last:pb-0 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-text">{dataset.name}</h3>
                  <MissionDatasetOriginBadge dataset={dataset} />
                  {dataset.origin === 'linkage-reference' && (
                    <span className="inline-flex shrink-0 items-center rounded-md bg-soft-blue px-2 py-1 text-xs font-medium text-primary">
                      연계용 데이터
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm leading-6 break-keep text-muted">
                  {dataset.description}
                </p>
              </div>
              <p className="flex shrink-0 flex-wrap divide-x divide-border text-xs leading-5 text-muted tabular-nums">
                {[
                  dataset.fileFormat,
                  `${dataset.rowCount.toLocaleString('ko-KR')}행`,
                  `${dataset.columnCount}개 컬럼`,
                  `v${dataset.version}`,
                ].map(value => (
                  <span key={value} className="px-2 first:pl-0 last:pr-0">
                    {value}
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">배정된 데이터셋이 없습니다.</p>
      )}
    </section>
  );
}
