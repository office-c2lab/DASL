import { analysisMetricName, analysisGroupColumns } from './missionAnalysisConditions.js';
import { noCodeAnalysisLabel } from './missionNoCodeAnalysis.js';
import { outlierConditionLabel } from './missionOutlierAnalysis.js';

export function getCompletedAnalysisRuns(runs = [], completion) {
  return runs.filter(
    run =>
      run.status === 'success' && run.result && (run.completedAt || completion?.runId === run.id)
  );
}

export function getAnalysisResultName(run) {
  if (run.resultName) return run.resultName;
  if (run.method && run.method !== 'basic') return '분석 결과';
  const columns = run.columns?.filter(Boolean).join(' · ');
  const metric = run.aggregations?.map(analysisMetricName).join(' · ') || columns;
  const grouping = analysisGroupColumns(run.groupBy).join(' · ');
  if (run.analysisType === 'query') return '데이터 조회 결과';
  if (run.analysisType === 'distribution') return `${columns || '데이터'} 분포`;
  if (run.analysisType === 'outlier') return `${columns || '데이터'} 이상값 탐색`;
  if (run.analysisType === 'trend')
    return `${[run.dimension || '기간', grouping].filter(Boolean).join(' · ')}별 ${metric || '지표'} 변화`;
  if (run.analysisType === 'regional')
    return `${[run.dimension || '지역', grouping].filter(Boolean).join(' · ')}별 ${metric || '지표'} 비교`;
  return `${grouping ? `${grouping}별 ` : ''}${metric || '데이터'} 집계`;
}
export function getAnalysisConditionSummary(run) {
  let text;
  if (run.method && run.method !== 'basic') text = '이전 분석 결과';
  else if (run.analysisType === 'query')
    text = run.columns?.length ? `${run.columns.join(' · ')} 조회` : '전체 행 조회';
  else if (run.analysisType === 'outlier') text = outlierConditionLabel(run.outlierSettings);
  else if (run.aggregations?.length && ['basic', 'trend', 'regional'].includes(run.analysisType))
    text = [
      ...(run.analysisType === 'basic' ? [] : [run.dimension]),
      ...analysisGroupColumns(run.groupBy),
      run.aggregations.map(analysisMetricName).join(' · '),
    ]
      .filter(Boolean)
      .join(' · ');
  else if (run.analysisType === 'distribution') text = '전체 행 개수';
  else
    text = [run.dimension, ...(run.columns ?? [])].filter(Boolean).join(' · ') || '이전 분석 조건';
  return `${text}${run.filters?.length ? ` · 필터 ${run.filters.length}개` : ''}`;
}
export function filterAnalysisResults(runs, search) {
  const query = String(search ?? '')
    .trim()
    .toLocaleLowerCase('ko-KR');
  return query
    ? runs.filter(run =>
        [
          getAnalysisResultName(run),
          run.targetName,
          run.method && run.method !== 'basic'
            ? '분석 결과'
            : noCodeAnalysisLabel(run.analysisType),
          getAnalysisConditionSummary(run),
        ].some(value =>
          String(value ?? '')
            .toLocaleLowerCase('ko-KR')
            .includes(query)
        )
      )
    : runs;
}
