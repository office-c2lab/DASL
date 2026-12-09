const format = value =>
  typeof value === 'number'
    ? value.toLocaleString('ko-KR', { maximumFractionDigits: 4 })
    : (value ?? '—');
export default function MissionAnalysisStatistics({ run, showTitle = true }) {
  if (!run)
    return (
      <p
        role="status"
        className="flex min-h-0 flex-1 items-center justify-center px-4 py-12 text-center text-sm text-muted"
      >
        현재 데이터와 조건으로 분석을 실행해 주세요.
      </p>
    );
  return (
    <div
      tabIndex={0}
      aria-label="분석 결과 스크롤 영역"
      className="min-h-0 flex-1 overflow-auto overscroll-contain pt-4"
    >
      {showTitle && (
        <h2 className="mb-3 text-sm font-semibold text-text">{run.targetName} · 기본 집계</h2>
      )}
      <table className="w-max min-w-full text-left text-xs">
        <caption className="sr-only">분석 결과 기초 통계</caption>
        <thead className="sticky top-0 z-10 bg-background text-muted">
          <tr>
            {['컬럼', '유효 값', '결측값', '표시 제한', '합계', '최솟값', '최댓값', '평균'].map(
              label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
                >
                  {label}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {run.result.map(stat => (
            <tr key={stat.column}>
              {[
                stat.column,
                stat.count,
                stat.missing,
                stat.suppressed,
                stat.sum,
                stat.min,
                stat.max,
                stat.mean,
              ].map((value, index) => (
                <td key={index} className="px-3 py-3 whitespace-nowrap text-text tabular-nums">
                  {format(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
