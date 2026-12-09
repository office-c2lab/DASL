import { formatAnalysisValue } from './missionAnalysisResultData';

export default function MissionRegionalGapSummary({ gaps }) {
  const format = value => (value === null ? '계산 불가' : formatAnalysisValue(value));
  return (
    <details className="shrink-0 text-xs text-muted">
      <summary className="cursor-pointer text-sm font-medium text-text">지역별 격차 요약</summary>
      <div className="mt-2 max-h-40 space-y-3 overflow-y-auto overscroll-contain">
        {gaps.metrics.map(metric => (
          <section key={metric.column} className="rounded-lg bg-background p-3">
            <h3 className="mb-2 font-medium text-text">
              {metric.column} · 유효 지역 {metric.comparedRegions}개
            </h3>
            <dl className="grid gap-2 sm:grid-cols-2">
              <div className="flex justify-between gap-3">
                <dt>지역 평균</dt>
                <dd className="font-medium text-text">{format(metric.mean)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>최대·최소 지역 차이</dt>
                <dd className="font-medium text-primary">{format(metric.absoluteGap)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>최대 지역</dt>
                <dd>
                  {metric.max ? `${metric.max.region} · ${format(metric.max.value)}` : '계산 불가'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>최소 지역</dt>
                <dd>
                  {metric.min ? `${metric.min.region} · ${format(metric.min.value)}` : '계산 불가'}
                </dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
    </details>
  );
}
