import { useMemo, useState } from 'react';
import MissionSourceData from './MissionSourceData';
import MissionLinkageComparison from './MissionLinkageComparison';
import { LINKAGE_PRIVACY_VERSION } from './missionLinkagePrivacy';
import { getLinkageBasicStatistics } from './missionLinkageEngine';

const format = value =>
  value === null
    ? '—'
    : typeof value === 'number'
      ? value.toLocaleString('ko-KR', { maximumFractionDigits: 4 })
      : String(value);
const th = 'border-b border-border px-3 py-3 text-xs font-medium whitespace-nowrap text-muted';
export default function MissionLinkageResults({ run, current }) {
  const [tab, setTab] = useState('data');
  const stats = useMemo(() => (run?.result ? getLinkageBasicStatistics(run.result) : []), [run]);
  if (!run?.result || run.result.privacyVersion !== LINKAGE_PRIVACY_VERSION)
    return (
      <div
        role="status"
        className="flex min-h-0 flex-1 items-center justify-center p-8 text-sm text-muted"
      >
        {run?.result
          ? '현재 개인정보 보호 기준으로 연계를 다시 실행해 주세요.'
          : '연계 조건을 설정한 후 실행해 주세요.'}
      </div>
    );
  const { result } = run;
  return (
    <div className="flex min-h-0 flex-1 flex-col pt-4">
      {!current && (
        <p role="status" className="mb-3 shrink-0 rounded-lg bg-soft-blue p-3 text-xs text-primary">
          최신 실행 결과가 아니거나 현재 조건과 다른 결과입니다. 현재 조건으로 다시 실행해 주세요.
        </p>
      )}
      <div
        aria-label="연계 결과 보기"
        className="flex min-w-0 shrink-0 items-center justify-between gap-3 border-b border-border pb-3"
      >
        <div className="flex min-w-0 gap-2 overflow-x-auto whitespace-nowrap">
          {[
            ['data', '데이터'],
            ['statistics', '기본 통계'],
            ['comparison', '비교 분석'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`min-h-8 shrink-0 cursor-pointer rounded-lg px-3 text-xs ${tab === value ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-background'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="shrink-0 text-xs text-muted tabular-nums">
          {result.rows.length.toLocaleString()}행 · {result.columns.length}열
        </p>
      </div>
      {tab === 'data' ? (
        <div className="flex min-h-0 flex-1 flex-col pt-3">
          <MissionSourceData
            datasetName="연계 결과"
            dataLabel="집계 데이터"
            source={{ columns: result.columns, rows: result.rows }}
          />
        </div>
      ) : (
        <div
          tabIndex={0}
          aria-label={tab === 'statistics' ? '연계 결과 기본 통계' : '연계 결과 비교 분석'}
          className="min-h-0 flex-1 overflow-auto overscroll-contain pt-3"
        >
          {tab === 'statistics' ? (
            <table className="w-max min-w-full text-left text-xs">
              <caption className="sr-only">연계 결과 컬럼별 기본 통계</caption>
              <thead className="sticky top-0 bg-background">
                <tr>
                  {['컬럼', '유효 값', '결측값', '표시 제한', '최솟값', '최댓값', '평균'].map(
                    label => (
                      <th key={label} className={th}>
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.map(stat => (
                  <tr key={stat.column}>
                    {[
                      stat.column,
                      stat.count,
                      stat.missing,
                      stat.suppressed,
                      stat.min,
                      stat.max,
                      stat.mean,
                    ].map((value, index) => (
                      <td
                        key={index}
                        className="px-3 py-3 whitespace-nowrap text-text tabular-nums"
                      >
                        {format(value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <>
              <MissionLinkageComparison key={run.id} run={run} />
              <table className="w-max min-w-full text-left text-xs">
                <caption className="sr-only">데이터셋별 연계 기준 집계 및 일치 현황</caption>
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    {[
                      '데이터셋',
                      '전처리된 행',
                      '집계 그룹',
                      '공통 일치',
                      '불일치',
                      '키 결측 그룹',
                    ].map(label => (
                      <th key={label} className={th}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.sources.map(source => (
                    <tr key={source.id}>
                      {[
                        source.name,
                        source.inputRows,
                        source.groupCount,
                        source.matchedGroups,
                        source.unmatchedGroups,
                        source.missingKeyGroups,
                      ].map((value, index) => (
                        <td
                          key={index}
                          className="px-3 py-3 whitespace-nowrap text-text tabular-nums"
                        >
                          {format(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs leading-5 text-muted">
                일치는 모든 데이터셋에 공통으로 존재하는 연계 키의 개수입니다. 연계 키에 빈 값이
                있는 그룹은 일치 대상에서 제외합니다.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
