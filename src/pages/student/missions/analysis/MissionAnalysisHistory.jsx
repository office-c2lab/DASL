import { outlierConditionLabel } from './missionOutlierAnalysis';
import { analysisMetricName } from './missionAnalysisConditions';
import { noCodeAnalysisLabel } from './missionNoCodeAnalysis';
import MissionWorkHistoryTable from '../shared/MissionWorkHistoryTable';
import MissionHistoryLoadButton from '../shared/MissionHistoryLoadButton';

export default function MissionAnalysisHistory({ history, targets, disabled, onLoad }) {
  return (
    <div
      tabIndex={0}
      aria-label="분석 작업 이력 스크롤 영역"
      className="min-h-0 flex-1 overflow-auto overscroll-contain"
    >
      {!history.length ? (
        <p className="py-12 text-center text-sm text-muted">실행한 분석 작업이 없습니다.</p>
      ) : (
        <MissionWorkHistoryTable
          caption="데이터 분석 실행 이력"
          columns={[
            ['순서', 'w-12'],
            ['작업', 'w-28'],
            ['대상 데이터셋', 'min-w-48'],
            ['처리 조건', 'min-w-40'],
            ['처리 결과', 'w-28'],
            ['관리', 'w-36'],
          ]}
        >
          {history.map((run, index) => (
            <tr key={run.id} className="align-top hover:bg-background">
              <td className="px-3 py-4 text-muted">{index + 1}</td>
              <th scope="row" className="px-3 py-4 font-semibold whitespace-nowrap text-text">
                {run.method === 'sql' ? 'SQL 분석' : noCodeAnalysisLabel(run.analysisType)}
              </th>
              <td className="px-3 py-4 text-text">{run.targetName}</td>
              <td
                title={run.method === 'sql' ? run.sql : undefined}
                className="px-3 py-4 text-muted"
              >
                {run.method === 'sql'
                  ? `조회·집계 SQL · ${run.sql.split('\n').length}줄`
                  : run.analysisType === 'outlier'
                    ? `${run.columns.join(' · ')} · ${outlierConditionLabel(run.outlierSettings)}`
                    : run.aggregations?.length
                      ? `${(run.analysisType === 'basic' ? run.groupBy : run.dimension) ? `${run.analysisType === 'basic' ? run.groupBy : run.dimension}별` : '전체 집계'} · ${run.aggregations.map(analysisMetricName).join(' · ')}`
                      : [run.dimension, ...run.columns].filter(Boolean).join(' · ')}
                {run.filters?.length > 0 && (
                  <span className="block pt-1">필터 {run.filters.length}개</span>
                )}
              </td>
              <td
                title={run.error || undefined}
                className={`px-3 py-4 whitespace-nowrap ${run.status === 'error' ? 'text-muted' : 'text-primary'}`}
              >
                {run.status === 'error'
                  ? '실행 실패'
                  : !Array.isArray(run.result)
                    ? `${run.result.rows.length}행 · ${run.result.columns.length}열`
                    : `${run.result.length}개 컬럼`}
              </td>
              <td className="px-2 py-3">
                <MissionHistoryLoadButton
                  ariaLabel={`${index + 1}번 분석 조건 불러오기`}
                  disabled={disabled || !targets.some(target => target.id === run.targetId)}
                  title={
                    !targets.some(target => target.id === run.targetId)
                      ? '현재 사용할 수 없는 데이터셋입니다.'
                      : undefined
                  }
                  onClick={() => onLoad(run)}
                />
              </td>
            </tr>
          ))}
        </MissionWorkHistoryTable>
      )}
    </div>
  );
}
