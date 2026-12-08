import { FolderOpen, RotateCw } from 'lucide-react';
import MissionWorkHistoryTable from '../shared/MissionWorkHistoryTable';
import { getLinkageFunctionSql, linkageJoinLabel } from './missionLinkageEngine';

const actionClass =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled';

export default function MissionLinkageHistory({
  history,
  disabled,
  onLoad,
  onRun,
  confirmedRunId,
}) {
  return (
    <div
      tabIndex={0}
      aria-label="연계 작업 이력 스크롤 영역"
      className="min-h-0 flex-1 overflow-auto overscroll-contain"
    >
      {!history.length ? (
        <p className="py-14 text-center text-sm text-muted">실행한 연계 작업이 없습니다.</p>
      ) : (
        <MissionWorkHistoryTable
          caption="데이터 연계 실행 이력"
          columns={[
            ['순서', 'w-12'],
            ['작업', 'w-32'],
            ['대상 데이터셋', 'w-40'],
            ['처리 조건', 'w-48'],
            ['처리 결과', 'min-w-72', 2],
            ['관리', 'w-48'],
          ]}
        >
          {history.map((run, index) => {
            const sourceIds = [
              run.config.baseDatasetId,
              ...run.config.datasetIds.filter(id => id !== run.config.baseDatasetId),
            ];
            const sources = sourceIds
              .map(id => run.sources.find(source => source.id === id))
              .filter(Boolean);
            const metrics = sources.flatMap(source => run.config.aggregations[source.id] ?? []);
            const metricDetails = sources
              .map(
                (source, sourceIndex) =>
                  `${String.fromCharCode(65 + sourceIndex)}: ${(
                    run.config.aggregations[source.id] ?? []
                  )
                    .map(
                      metric =>
                        `${getLinkageFunctionSql(metric.fn)}(${metric.column === '__rows__' ? '전체 행' : metric.column}) → ${metric.alias}`
                    )
                    .join(', ')}`
              )
              .join('\n');
            return (
              <tr key={run.id} className="align-top hover:bg-background">
                <td className="px-3 py-4 text-muted tabular-nums">{index + 1}</td>
                <th
                  scope="row"
                  className="px-3 py-4 font-semibold whitespace-nowrap text-text"
                  title={new Intl.DateTimeFormat('ko-KR', {
                    timeZone: 'Asia/Seoul',
                    dateStyle: 'medium',
                    timeStyle: 'medium',
                  }).format(new Date(run.savedAt))}
                >
                  데이터 연계
                  {run.id === confirmedRunId && (
                    <span className="mt-1 block text-xs font-medium text-primary">
                      현재 확정 결과
                    </span>
                  )}
                  <time className="sr-only" dateTime={run.savedAt}>
                    {run.savedAt}
                  </time>
                </th>
                <td className="px-3 py-4 leading-5 whitespace-nowrap text-text">
                  {sources.map((source, sourceIndex) => (
                    <p key={source.id}>
                      <span className="mr-1.5 font-medium text-primary">
                        {String.fromCharCode(65 + sourceIndex)}
                      </span>
                      {source.name}
                    </p>
                  ))}
                </td>
                <td className="space-y-1 px-3 py-4 leading-5 whitespace-nowrap text-muted">
                  <p>{linkageJoinLabel(run.config.joinType)}</p>
                  <p title={metricDetails}>
                    연결 기준 {run.config.keys.length}개 · 집계 {metrics.length}개
                  </p>
                </td>
                <td
                  className={`w-px min-w-36 py-4 pr-2 pl-3 text-left leading-5 font-medium whitespace-nowrap tabular-nums ${run.status === 'success' ? 'text-primary' : 'text-muted'}`}
                >
                  {run.result
                    ? `${run.result.rows.length.toLocaleString()}행 · ${run.result.columns.length}열`
                    : '실행 실패'}
                </td>
                <td className="min-w-36 py-4 pr-3 pl-2 text-left leading-5 whitespace-nowrap text-muted tabular-nums">
                  {run.result ? (
                    `일치 ${run.result.matchedGroups.toLocaleString()}개 · 불일치 ${run.result.unmatchedGroups.toLocaleString()}개`
                  ) : (
                    <span title={run.error} className="inline-block max-w-80 truncate align-bottom">
                      {run.error}
                    </span>
                  )}
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-1 whitespace-nowrap">
                    <button
                      type="button"
                      aria-label={`${index + 1}번 연계 조건 불러오기`}
                      onClick={() => onLoad(run)}
                      disabled={disabled}
                      className={actionClass}
                    >
                      <FolderOpen size={15} aria-hidden="true" />
                      조건 불러오기
                    </button>
                    <button
                      type="button"
                      aria-label={`${index + 1}번 연계 작업 재실행`}
                      onClick={() => onRun(run)}
                      disabled={disabled}
                      className={actionClass}
                    >
                      <RotateCw size={15} aria-hidden="true" />
                      재실행
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </MissionWorkHistoryTable>
      )}
    </div>
  );
}
