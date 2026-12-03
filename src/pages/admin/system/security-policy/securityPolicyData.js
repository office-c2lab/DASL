export const defaultSecurityPolicy = {
  version: '1.0',
  missionScopedAccess: true,
  isolatedStudentWorkspaces: true,
  blockIndividualLookup: true,
  suppressSmallAggregates: true,
  showSensitiveRiskNotice: true,
  minAggregationCount: 5,
  studentRawDownload: 'restricted',
  resultSharing: 'conditional',
  resultFileExport: 'conditional',
  revision: 0,
  updatedAt: '2026-11-15T00:00:00Z',
  updatedBy: '관리자',
};

export const downloadOptions = [
  { value: 'restricted', label: '제한' },
  { value: 'allowed', label: '정책 충족 시 허용' },
];
export const resultOptions = [
  { value: 'conditional', label: '정책 충족 시 허용' },
  { value: 'restricted', label: '제한' },
];
export const editablePolicyKeys = [
  'minAggregationCount',
  'studentRawDownload',
  'resultSharing',
  'resultFileExport',
];

export function normalizeSecurityPolicy(policy = {}) {
  return {
    ...defaultSecurityPolicy,
    ...policy,
    missionScopedAccess: true,
    isolatedStudentWorkspaces: true,
    blockIndividualLookup: true,
    suppressSmallAggregates: true,
    showSensitiveRiskNotice: true,
    minAggregationCount:
      Number.isSafeInteger(policy.minAggregationCount) && policy.minAggregationCount >= 2
        ? policy.minAggregationCount
        : 5,
    studentRawDownload: downloadOptions.some(option => option.value === policy.studentRawDownload)
      ? policy.studentRawDownload
      : 'restricted',
    resultSharing: resultOptions.some(option => option.value === policy.resultSharing)
      ? policy.resultSharing
      : 'conditional',
    resultFileExport: resultOptions.some(option => option.value === policy.resultFileExport)
      ? policy.resultFileExport
      : 'conditional',
  };
}

export function formatPolicyModifiedAt(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return '—';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(value))
    .replaceAll('-', '.');
}
