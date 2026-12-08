import { lazy, Suspense } from 'react';
import { ChartNoAxesCombined } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { getDistributionSummary } from '../../../../services/profiling/distribution.js';

const DistributionChart = lazy(() => import('../../../../components/charts/DistributionChart'));
const number = value => value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const summaryValue = value =>
  value === null || value === undefined
    ? '—'
    : typeof value === 'number'
      ? value.toLocaleString('ko-KR', { maximumSignificantDigits: 12 })
      : value;

export default function MissionColumnDistribution({ result, stale, column, onColumnChange }) {
  const profiles = result.profiles.filter(profile => profile.distribution);
  const profile = profiles.find(item => item.name === column) ?? profiles[0];
  if (!profile)
    return (
      <p className="py-10 text-center text-sm text-muted">
        데이터 분포를 선택한 뒤 프로파일링을 실행해 주세요.
      </p>
    );
  const distribution = profile.distribution;
  const numeric = distribution.kind === 'numeric';

  return (
    <div className="@container flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-muted">
          {numeric
            ? distribution.discrete
              ? '숫자형 · 값별 분포'
              : '숫자형 · 구간별 분포'
            : distribution.kind === 'empty'
              ? '값 없음'
              : `${profile.typeLabel ?? profile.type} · 상위 10개 값과 나머지 합계`}
        </p>
        <CustomDropdown
          floating
          ariaLabel="분포를 분석할 컬럼"
          value={profile.name}
          options={profiles.map(item => item.name)}
          onChange={onColumnChange}
          className="w-full sm:w-48"
        />
      </div>
      {stale && (
        <p role="status" className="shrink-0 rounded-lg bg-soft-blue p-3 text-xs text-primary">
          점검 조건이 변경되었습니다. 다시 실행하면 현재 조건의 분포가 표시됩니다.
        </p>
      )}
      <dl
        aria-label={`${profile.name} 분포 요약`}
        className="grid shrink-0 grid-cols-2 gap-3 @min-[28rem]:grid-cols-4"
      >
        {getDistributionSummary(distribution).map(item => (
          <div key={item.label} className="min-w-0 rounded-xl bg-background p-4">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd
              title={
                item.value === null || item.value === undefined ? undefined : String(item.value)
              }
              className="mt-2 truncate text-lg font-semibold text-text tabular-nums"
            >
              {summaryValue(item.value)}
              {item.value !== null && item.value !== undefined && item.unit && (
                <span className="ml-0.5 text-xs font-normal text-muted">{item.unit}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {!numeric && distribution.mode && (
        <p className="shrink-0 break-words text-sm text-muted">
          최빈값 <span className="font-medium text-text">{distribution.mode.label}</span>
          {distribution.mode.tieCount > 1 ? ` 외 ${distribution.mode.tieCount - 1}개` : ''} · 각{' '}
          {number(distribution.mode.count)}개 (
          {number((distribution.mode.count / distribution.validCount) * 100)}%, 유효 데이터 기준)
        </p>
      )}
      {distribution.kind === 'empty' ? (
        <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3 py-8 text-center text-sm text-muted">
          <ChartNoAxesCombined size={28} className="text-disabled" aria-hidden="true" />
          <p>모든 값이 비어 있어 분포를 표시할 수 없습니다.</p>
        </div>
      ) : (
        <>
          <div className="shrink-0">
            <Suspense
              fallback={
                <div
                  role="status"
                  className="flex h-72 items-center justify-center text-sm text-muted"
                >
                  차트를 불러오는 중입니다.
                </div>
              }
            >
              <DistributionChart data={distribution.data} label={profile.name} />
            </Suspense>
          </div>
          {numeric && !distribution.discrete && distribution.data.length > 1 && (
            <p className="shrink-0 text-xs leading-5 text-muted">
              구간은 시작값을 포함하고 끝값을 제외하며, 마지막 구간은 최댓값까지 포함합니다.
            </p>
          )}
          <table className="w-full shrink-0 text-left text-sm">
            <caption className="sr-only">{profile.name} 분포의 빈도와 비율</caption>
            <thead className="bg-background text-xs text-muted">
              <tr>
                {[numeric && !distribution.discrete ? '구간' : '값', '빈도', '비율'].map(label => (
                  <th
                    key={label}
                    scope="col"
                    className="border-b border-border px-3 py-3 font-medium"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {distribution.data.map(item => (
                <tr key={item.key}>
                  <th
                    scope="row"
                    className="max-w-64 break-words px-3 py-2.5 font-normal text-text"
                  >
                    {item.label}
                  </th>
                  <td className="px-3 py-2.5 text-muted tabular-nums">{number(item.count)}개</td>
                  <td className="px-3 py-2.5 text-muted tabular-nums">
                    {number((item.count / distribution.validCount) * 100)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
