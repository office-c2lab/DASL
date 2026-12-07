import { useState } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { linkageJoinLabel } from './missionLinkageEngine';

export default function MissionLinkageHistory({ history, disabled, onLoad, onRun, onReset }) {
  const [selectedId, setSelectedId] = useState(null);
  const selected = history.find(run => run.id === selectedId) ?? history.at(-1);
  return (
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain pt-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-text">작업 이력</h2>
        <p className="text-xs text-muted">총 {history.length}건</p>
      </div>
      {!history.length ? (
        <p className="py-14 text-center text-sm text-muted">실행한 연계 작업이 없습니다.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-xs">
              <caption className="sr-only">데이터 연계 실행 이력</caption>
              <thead className="bg-background text-muted">
                <tr>
                  {['순서', '연계 기준', '연계 방식', '결과', '상태'].map(label => (
                    <th key={label} className="border-b border-border px-3 py-3 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...history].reverse().map((run, index) => (
                  <tr
                    key={run.id}
                    className={selected?.id === run.id ? 'bg-soft-blue' : 'hover:bg-background'}
                  >
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        aria-label={`${history.length - index}번 연계 작업 상세 보기`}
                        aria-pressed={selected?.id === run.id}
                        onClick={() => setSelectedId(run.id)}
                        className="cursor-pointer rounded px-1 py-1 font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {String(history.length - index).padStart(2, '0')}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-text">
                      {run.config.keys.map(key => key.baseColumn).join(' · ')}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {linkageJoinLabel(run.config.joinType)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-text tabular-nums">
                      {run.result
                        ? `${run.result.rows.length.toLocaleString()}행 · ${run.result.columns.length}열`
                        : '결과 없음'}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1 ${run.status === 'success' ? 'text-primary' : 'text-muted'}`}
                      >
                        {run.status === 'success' ? (
                          <CheckCircle2 size={14} aria-hidden="true" />
                        ) : (
                          <CircleAlert size={14} aria-hidden="true" />
                        )}
                        {run.status === 'success' ? '성공' : '실패'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected && (
            <section aria-label="작업 이력 상세" className="mt-4 rounded-xl bg-background p-4">
              <h3 className="border-b border-border pb-3 text-sm font-medium text-text">
                작업 이력 상세
              </h3>
              <dl className="mt-4 space-y-4 text-xs leading-5">
                <div>
                  <dt className="text-muted">실행 시각</dt>
                  <dd className="mt-1 text-text">
                    <time dateTime={selected.savedAt}>
                      {new Intl.DateTimeFormat('ko-KR', {
                        timeZone: 'Asia/Seoul',
                        dateStyle: 'medium',
                        timeStyle: 'medium',
                      }).format(new Date(selected.savedAt))}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">사용 데이터셋</dt>
                  <dd className="mt-1 text-text">
                    {selected.sources.map(source => source.name).join(' · ')}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">연계 기준</dt>
                  <dd className="mt-1 text-text">
                    {selected.config.keys.map((key, index) => (
                      <p key={key.id ?? index}>
                        {[
                          key.baseColumn,
                          ...selected.config.datasetIds
                            .filter(id => id !== selected.config.baseDatasetId)
                            .map(id => key.targets[id]),
                        ].join(' / ')}
                      </p>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">집계 조건</dt>
                  <dd className="mt-1 text-text">
                    {selected.sources.map(source => (
                      <p key={source.id}>
                        {source.name}:{' '}
                        {(selected.config.aggregations[source.id] ?? [])
                          .map(
                            metric =>
                              `${metric.fn.toUpperCase()}(${metric.column === '__rows__' ? '전체 행' : metric.column}) → ${metric.alias}`
                          )
                          .join(', ')}
                      </p>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">연계 방식</dt>
                  <dd className="mt-1 text-text">{linkageJoinLabel(selected.config.joinType)}</dd>
                </div>
                {selected.error && (
                  <div>
                    <dt className="text-muted">실행 오류</dt>
                    <dd className="mt-1 text-primary">{selected.error}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={onReset}
                  disabled={disabled}
                  className={`${secondaryButtonClass} mr-auto disabled:opacity-50`}
                >
                  조건 초기화
                </button>
                <button
                  type="button"
                  onClick={() => onLoad(selected)}
                  disabled={disabled}
                  className={`${secondaryButtonClass} disabled:opacity-50`}
                >
                  조건 불러오기
                </button>
                <button
                  type="button"
                  onClick={() => onRun(selected.config)}
                  disabled={disabled}
                  className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 text-xs font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
                >
                  재실행
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
