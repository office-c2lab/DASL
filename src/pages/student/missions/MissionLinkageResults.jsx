import { useMemo, useState } from 'react';
import { ArrowDown, CheckCircle2 } from 'lucide-react';
import MissionSourceData from './MissionSourceData';
import {
  getLinkageBasicStatistics,
  getLinkageFunctionSql,
  linkageJoinLabel,
} from './missionLinkageEngine';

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
  if (!run?.result)
    return (
      <div
        role="status"
        className="flex min-h-0 flex-1 items-center justify-center p-8 text-sm text-muted"
      >
        연계 조건을 설정한 후 실행해 주세요.
      </div>
    );
  const { result } = run;
  return (
    <div className="flex min-h-0 flex-1 flex-col pt-4">
      {!current && (
        <p role="status" className="mb-3 shrink-0 rounded-lg bg-soft-blue p-3 text-xs text-primary">
          현재 조건과 다른 실행 결과입니다. 조건을 적용하려면 다시 실행해 주세요.
        </p>
      )}
      <div className="max-h-64 shrink-0 overflow-y-auto">
        <div
          aria-label="연계 데이터 흐름"
          className={`grid gap-3 sm:grid-cols-2 ${result.sources.length > 2 ? 'xl:grid-cols-3' : ''}`}
        >
          {result.sources.map(source => (
            <div key={source.id} className="min-w-0 rounded-xl border border-border p-3">
              <p className="text-sm font-medium text-text">{source.name}</p>
              <p className="mt-1 text-xs text-muted">{source.keyColumns.join(' · ')}별 집계</p>
              <p className="mt-2 text-xs leading-5 text-primary">
                {source.aggregations
                  .map(
                    metric =>
                      `${getLinkageFunctionSql(metric.fn)}(${metric.column === '__rows__' ? '전체 행' : metric.column})`
                  )
                  .join(', ')}
              </p>
            </div>
          ))}
        </div>
        <ArrowDown size={20} className="mx-auto my-3 text-light-blue" aria-hidden="true" />
        <div className="rounded-xl bg-soft-blue p-3 text-center">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
            <CheckCircle2 size={16} aria-hidden="true" />
            {run.config.keys.map(key => key.baseColumn).join(' · ')} 기준 집계 연계 완료
          </p>
          <p className="mt-1 text-xs text-muted">{linkageJoinLabel(run.config.joinType)}</p>
        </div>
      </div>
      <div className="mt-5 flex shrink-0 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연계 결과 데이터</h2>
        <p className="text-xs text-muted tabular-nums">
          {result.rows.length.toLocaleString()}행 · {result.columns.length}열
        </p>
      </div>
      <div
        aria-label="연계 결과 보기"
        className="mt-3 flex shrink-0 gap-2 border-b border-border pb-3"
      >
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
            className={`min-h-8 cursor-pointer rounded-lg px-3 text-xs ${tab === value ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-background'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'data' ? (
        <div className="flex min-h-0 flex-1 flex-col pt-3">
          <MissionSourceData
            datasetName="연계 결과"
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
              <thead className="sticky top-0 bg-surface">
                <tr>
                  {['컬럼', '유효 값', '결측값', '최솟값', '최댓값', '평균'].map(label => (
                    <th key={label} className={th}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.map(stat => (
                  <tr key={stat.column}>
                    {[stat.column, stat.count, stat.missing, stat.min, stat.max, stat.mean].map(
                      (value, index) => (
                        <td
                          key={index}
                          className="px-3 py-3 whitespace-nowrap text-text tabular-nums"
                        >
                          {format(value)}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <>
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
      <div className="mt-3 flex shrink-0 gap-4 border-t border-border pt-3 text-xs tabular-nums">
        <span className="text-primary">일치 {result.matchedGroups.toLocaleString()}개</span>
        <span className="text-muted">불일치 {result.unmatchedGroups.toLocaleString()}개</span>
      </div>
    </div>
  );
}
