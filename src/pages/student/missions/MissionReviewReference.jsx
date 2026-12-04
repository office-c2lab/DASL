import { ChevronDown } from 'lucide-react';

const format = value =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'number'
      ? value.toLocaleString('ko-KR', { maximumSignificantDigits: 12 })
      : String(value);

const percent = value => value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export default function MissionReviewReference({ reference, detail, distributionReview = false }) {
  if (!reference?.length) return null;
  return (
    <details className="group/reference mt-3 border-t border-border pt-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        판단 당시 분석 결과
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="shrink-0 transition-transform group-open/reference:rotate-180"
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
      {detail?.data?.length > 0 && (
        <details className="group/distribution mt-3 rounded-lg border border-border p-3 text-xs text-text">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
            판단 당시 분포 상세
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="shrink-0 transition-transform group-open/distribution:rotate-180"
            />
          </summary>
          {detail.kind === 'numeric' && !detail.discrete && (
            <p className="mt-3 leading-5 text-muted">
              시작값 포함 · 끝값 제외 · 마지막 구간은 최댓값 포함
            </p>
          )}
          <table className="mt-3 w-full table-fixed text-left">
            <caption className="sr-only">
              판단 당시 저장한 데이터 분포와 유효 데이터 기준 비율
            </caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="w-1/2 py-2 font-medium">
                  {detail.kind === 'numeric' && !detail.discrete ? '구간' : '값'}
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  빈도
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  비율
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {detail.data.map(item => (
                <tr key={item.key}>
                  <th scope="row" className="break-words py-2 pr-2 font-normal">
                    {item.label}
                  </th>
                  <td className="py-2 text-right tabular-nums">{format(item.count)}</td>
                  <td className="py-2 text-right tabular-nums">
                    {percent(detail.validCount ? (item.count / detail.validCount) * 100 : 0)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
      {distributionReview && !detail?.data?.length && (
        <p className="mt-3 text-xs leading-5 text-muted">
          이 기록에는 당시 분포 상세가 저장되어 있지 않습니다.
        </p>
      )}
    </details>
  );
}
