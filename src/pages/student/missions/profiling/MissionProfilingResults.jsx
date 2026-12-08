import { ChartNoAxesCombined } from 'lucide-react';

const number = value =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

export default function MissionProfilingResults({ result, stale, selectedColumn, onSelectColumn }) {
  if (!result)
    return (
      <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-2 px-3 py-10 text-center text-sm lg:min-h-0">
        <ChartNoAxesCombined size={28} className="mb-1 text-disabled" aria-hidden="true" />
        <p className="font-medium text-text">프로파일링을 실행해 주세요.</p>
        <p className="text-xs text-muted">선택한 조건에 따라 품질 점검 결과가 표시됩니다.</p>
      </div>
    );
  const metrics = [
    ...(result.checks.includes('missing') ? [{ key: 'missing', label: '결측값' }] : []),
    ...(result.checks.includes('duplicates') ? [{ key: 'duplicates', label: '중복값' }] : []),
    ...(result.checks.includes('unique') ? [{ key: 'unique', label: '고유값' }] : []),
  ];
  const showStatistics = result.checks.includes('statistics');

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {stale && (
        <p role="status" className="shrink-0 rounded-lg bg-soft-blue p-3 text-xs text-primary">
          점검 조건이 변경되었습니다. 현재 조건으로 다시 실행해 주세요.
        </p>
      )}
      <div className="min-h-0 overflow-auto overscroll-contain">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">전체 데이터 프로파일링 결과</caption>
          <thead className="sticky top-0 z-10 bg-background text-xs text-muted">
            <tr>
              {[
                '컬럼명',
                '유형',
                ...metrics.map(metric => metric.label),
                ...(showStatistics ? ['최솟값', '최댓값', '평균'] : []),
              ].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {result.profiles.map(profile => (
              <tr
                key={profile.name}
                onClick={
                  onSelectColumn
                    ? event => {
                        if (!event.target.closest('button')) onSelectColumn(profile.name);
                      }
                    : undefined
                }
                className={
                  onSelectColumn
                    ? `cursor-pointer transition-colors ${selectedColumn === profile.name ? 'bg-soft-blue' : 'hover:bg-background'}`
                    : ''
                }
              >
                <th scope="row" className="px-3 py-3 font-medium whitespace-nowrap">
                  {onSelectColumn ? (
                    <button
                      type="button"
                      onClick={() => onSelectColumn(profile.name)}
                      aria-label={`${profile.name} 품질 검토`}
                      aria-pressed={selectedColumn === profile.name}
                      className="cursor-pointer text-left hover:text-primary"
                    >
                      {profile.name}
                    </button>
                  ) : (
                    profile.name
                  )}
                </th>
                <td className="px-3 py-3 text-xs whitespace-nowrap text-muted">
                  {profile.typeLabel ?? profile.type}
                </td>
                {metrics.map(metric => (
                  <td key={metric.key} className="px-3 py-3 tabular-nums">
                    {number(profile[metric.key])}
                  </td>
                ))}
                {showStatistics &&
                  ['min', 'max', 'mean'].map(key => (
                    <td
                      key={key}
                      title={
                        !profile.statistics ? '기초통계는 숫자형 컬럼에만 적용됩니다.' : undefined
                      }
                      className="px-3 py-3 tabular-nums"
                    >
                      {number(profile.statistics?.[key])}
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
