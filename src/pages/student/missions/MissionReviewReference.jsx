import { ChevronDown } from 'lucide-react';

const format = value =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'number'
      ? value.toLocaleString('ko-KR', { maximumSignificantDigits: 12 })
      : String(value);

const percent = value => value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export default function MissionReviewReference({ reference, detail }) {
  if (!reference?.length) return null;
  return (
    <details className="group mt-3 border-t border-border pt-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        판단 당시 분석 결과
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <dl className="mt-3 space-y-2 rounded-lg bg-background p-3 text-xs">
        {reference.map(item => (
          <div key={item.label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 text-text">{item.label}</dt>
            <dd className="min-w-0 break-words text-right text-text tabular-nums">
              {item.unit === '%' && typeof item.value === 'number'
                ? percent(item.value)
                : format(item.value)}
              {item.value !== null && item.value !== undefined ? item.unit : ''}
            </dd>
          </div>
        ))}
        {detail?.mode && (
          <>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-text">최빈값</dt>
              <dd className="min-w-0 break-words text-right text-text">
                {detail.mode.label}
                {detail.mode.tieCount > 1 ? ` 외 ${detail.mode.tieCount - 1}개` : ''}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-text">최빈값 빈도</dt>
              <dd className="min-w-0 text-right text-text tabular-nums">
                {detail.mode.tieCount > 1 ? '각 ' : ''}
                {format(detail.mode.count)}개 (
                {percent(detail.validCount ? (detail.mode.count / detail.validCount) * 100 : 0)}%)
              </dd>
            </div>
          </>
        )}
      </dl>
    </details>
  );
}
