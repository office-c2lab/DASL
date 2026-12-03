export const datasetSecurityOptions = [
  { value: 'inherit', label: '전역 정책 준수' },
  { value: 'restricted', label: '제한' },
];

export function normalizeDatasetSecurity(dataset = {}) {
  const valid = value => datasetSecurityOptions.some(option => option.value === value);
  return {
    rawDownloadPolicy:
      dataset.rawDownloadPolicy === 'conditional'
        ? 'inherit'
        : valid(dataset.rawDownloadPolicy)
          ? dataset.rawDownloadPolicy
          : 'restricted',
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

export function datasetSecurityLabel(value) {
  return datasetSecurityOptions.find(option => option.value === value)?.label ?? '전역 정책 준수';
}
