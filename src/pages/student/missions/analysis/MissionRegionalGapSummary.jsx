import { formatAnalysisValue } from './missionAnalysisResultData';

export default function MissionRegionalGapSummary({ gaps }) {
  const format = value => (value === null ? '계산 불가' : formatAnalysisValue(value));
  return (
    <div
      aria-label="지역별 격차 요약"
      className="max-h-64 shrink-0 space-y-3 overflow-y-auto overscroll-contain"
    >
      {gaps.metrics.map(metric => (
        <section key={metric.column} aria-label={`${metric.column} 지역별 격차`}>
          {gaps.metrics.length > 1 && (
            <h3 className="mb-2 text-sm font-medium text-text">{metric.column}</h3>
          )}
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="min-w-0 rounded-xl bg-background p-3">
              <dt className="text-sm text-muted">지역 평균</dt>
              <dd className="mt-1 text-xl font-semibold text-text tabular-nums">
                {format(metric.mean)}
              </dd>
            </div>
            <div className="min-w-0 rounded-xl bg-background p-3">
              <dt className="text-sm text-muted">최대·최소 격차</dt>
              <dd className="mt-1 text-xl font-semibold text-text tabular-nums">
                {format(metric.absoluteGap)}
              </dd>
            </div>
            <div className="min-w-0 rounded-xl bg-background p-3">
              <dt className="text-sm text-muted">최대 지역</dt>
              <dd className="mt-1">
                <span
                  title={metric.max?.region}
                  className="block truncate text-xl font-semibold text-text"
                >
                  {metric.max?.region ?? '계산 불가'}
                </span>
                {metric.max && (
                  <span className="mt-1 block text-sm text-muted tabular-nums">
                    {format(metric.max.value)}
                  </span>
                )}
              </dd>
            </div>
            <div className="min-w-0 rounded-xl bg-background p-3">
              <dt className="text-sm text-muted">최소 지역</dt>
              <dd className="mt-1">
                <span
                  title={metric.min?.region}
                  className="block truncate text-xl font-semibold text-text"
                >
                  {metric.min?.region ?? '계산 불가'}
                </span>
                {metric.min && (
                  <span className="mt-1 block text-sm text-muted tabular-nums">
                    {format(metric.min.value)}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </section>
      ))}
    </div>
  );
}
