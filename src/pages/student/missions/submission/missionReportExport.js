import { effectiveDatasetSecurity } from '../../../admin/datasets/datasetSecurity.js';

export function getReportExportRestriction(submission, policy, datasets) {
  if (policy.resultFileExport === 'restricted')
    return '플랫폼의 분석 결과 파일 출력 정책에 따라 반출이 제한되어 있습니다.';
  const visited = new Set();
  function checkSource(id) {
    if (!id) return '분석 결과의 원본 데이터 정보를 확인할 수 없어 반출할 수 없습니다.';
    if (visited.has(id)) return '';
    visited.add(id);
    const dataset = datasets.find(item => item.id === id);
    if (!dataset) return '분석에 사용한 데이터셋의 반출 정책을 확인할 수 없습니다.';
    if (effectiveDatasetSecurity(dataset, policy).resultFileExport === 'restricted')
      return `${dataset.name}의 분석 결과는 반출이 허용되지 않습니다.${dataset.usageRestrictions?.trim() ? ` ${dataset.usageRestrictions.trim()}` : ''}`;
    for (const source of dataset.provenance?.sources ?? []) {
      const reason = checkSource(source.id ?? source.datasetId);
      if (reason) return reason;
    }
    return '';
  }
  for (const run of submission.savedDashboard.runs) {
    const snapshot = run.sourceSnapshot;
    const id =
      snapshot?.datasetId ??
      (run.targetId?.startsWith('preprocessed:')
        ? run.targetId.slice('preprocessed:'.length)
        : null);
    const sources = snapshot?.lineageSources ?? [];
    const reason = id ? checkSource(id) : sources.length ? '' : checkSource(null);
    if (reason) return reason;
    for (const source of sources) {
      const sourceReason = checkSource(source.id ?? source.datasetId);
      if (sourceReason) return sourceReason;
    }
  }
  return '';
}
