import { ChartNoAxesCombined } from 'lucide-react';

const number = value =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

export default function MissionProfilingResults({ result, stale }) {
  if (!result)
    return (
      <div className="flex h-full min-h-64 flex-col items-center justify-center gap-2 px-3 py-10 text-center text-sm">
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p>
          전체 {result.rowCount.toLocaleString('ko-KR')}행 · {result.columns.length}개 컬럼 ·{' '}
          {result.checks.length}개 점검 항목
        </p>
        <span className="rounded-full bg-background px-2.5 py-1">전체 데이터 기준</span>
      </div>
      {stale && (
        <p role="status" className="rounded-lg bg-soft-blue p-3 text-xs text-primary">
          점검 조건이 변경되었습니다. 현재 조건으로 다시 실행해 주세요.
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">전체 데이터 프로파일링 결과</caption>
          <thead className="bg-background text-xs text-muted">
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
              <tr key={profile.name}>
                <th scope="row" className="px-3 py-3 font-medium whitespace-nowrap">
                  {profile.name}
                </th>
                <td className="px-3 py-3 text-xs whitespace-nowrap text-muted">{profile.type}</td>
                {metrics.map(metric => (
                  <td key={metric.key} className="px-3 py-3 tabular-nums">
                    {number(profile[metric.key])}
                  </td>
                ))}
                {showStatistics &&
                  ['min', 'max', 'mean'].map(key => (
                    <td key={key} className="px-3 py-3 tabular-nums">
                      {number(profile.statistics?.[key])}
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-5 text-muted">
        등록된 원본 파일의 전체 행을 분석한 결과입니다. 중복값은 빈 값을 제외하고 최초 등장 이후
        반복된 개수이며, 기초통계는 숫자형 컬럼에 표시됩니다.
      </p>
    </div>
  );
}
