import { useState } from 'react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';

export default function MissionProfilingDistribution({ result, stale }) {
  const [distributionColumn, setDistributionColumn] = useState('');
  if (!result?.checks.includes('distribution')) return null;
  const distribution =
    result.profiles.find(profile => profile.name === distributionColumn) ?? result.profiles[0];
  const maxCount = Math.max(1, ...(distribution?.distribution ?? []).map(item => item.count));
  return (
    <section aria-label="데이터 분포" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">값별 빈도 · 상위 8개</h2>
        <CustomDropdown
          ariaLabel="분포를 확인할 컬럼"
          value={distribution.name}
          options={result.columns}
          onChange={setDistributionColumn}
          className="w-full sm:w-52"
        />
      </div>
      {stale && (
        <p role="status" className="text-xs leading-5 text-muted">
          이전 실행 결과입니다. 변경한 조건을 반영하려면 프로파일링을 다시 실행해 주세요.
        </p>
      )}
      {distribution.distribution.length ? (
        <ul className="space-y-2">
          {distribution.distribution.map(item => (
            <li
              key={item.value}
              className="grid grid-cols-[minmax(0,1fr)_2fr_auto] items-center gap-3 text-xs"
            >
              <span className="truncate text-muted" title={item.value}>
                {item.value}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-background">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </span>
              <span className="text-text tabular-nums">{item.count}건</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">값이 없어 분포를 표시할 수 없습니다.</p>
      )}
    </section>
  );
}
