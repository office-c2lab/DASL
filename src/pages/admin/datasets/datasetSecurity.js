export const datasetSecurityOptions = [
  { value: 'inherit', label: '전역 정책 준수' },
  { value: 'restricted', label: '제한' },
  { value: 'conditional', label: '정책 충족 시 허용' },
];

export function normalizeDatasetSecurity(dataset = {}) {
  const valid = value => datasetSecurityOptions.some(option => option.value === value);
  return {
    rawDownloadPolicy: valid(dataset.rawDownloadPolicy) ? dataset.rawDownloadPolicy : 'restricted',
    resultUsePolicy: valid(dataset.resultUsePolicy) ? dataset.resultUsePolicy : 'inherit',
    usageRestrictions:
      typeof dataset.usageRestrictions === 'string' ? dataset.usageRestrictions.trim() : '',
  };
}

export function effectiveDatasetSecurity(dataset, policy) {
  const security = normalizeDatasetSecurity(dataset);
  const effective = (local, global) =>
    local === 'restricted' || global === 'restricted' ? 'restricted' : 'conditional';
  return {
    studentRawDownload: effective(security.rawDownloadPolicy, policy.studentRawDownload),
    resultSharing: effective(security.resultUsePolicy, policy.resultSharing),
    resultFileExport: effective(security.resultUsePolicy, policy.resultFileExport),
  };
}

export function validateDatasetSecurity(dataset, policy) {
  const security = normalizeDatasetSecurity(dataset);
  if (security.rawDownloadPolicy === 'conditional' && policy.studentRawDownload === 'restricted')
    throw new Error('전역 보안 정책에 따라 학생 원본 다운로드는 제한해야 합니다.');
  if (
    security.resultUsePolicy === 'conditional' &&
    (policy.resultSharing === 'restricted' || policy.resultFileExport === 'restricted')
  )
    throw new Error('분석 결과 공유 및 반출은 전역 정책을 준수하거나 제한해야 합니다.');
  return security;
}

export function datasetSecurityLabel(value) {
  return datasetSecurityOptions.find(option => option.value === value)?.label ?? '전역 정책 준수';
}
