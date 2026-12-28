export const sourceSensitivityOptions = [
  { value: 'public', label: '공개', description: '외부에 공개하고 활용할 수 있는 원본 데이터' },
  { value: 'internal', label: '내부 활용', description: '기관 내부 목적으로 활용하는 원본 데이터' },
  {
    value: 'restricted',
    label: '반출 불가',
    description: '민감정보 노출 등의 위험으로 외부 반출이 불가한 원본 데이터',
  },
];

export const isSourceSensitivity = value =>
  sourceSensitivityOptions.some(option => option.value === value);

export const sourceUsageOptions = [
  { value: 'internalAnalysis', label: '기관 내부 분석' },
  { value: 'aggregateAnalysis', label: '통계 및 집계 분석' },
  { value: 'resultSharing', label: '원본 데이터 내부 공유' },
  { value: 'externalPublication', label: '원본 데이터 외부 공개' },
  { value: 'rawExport', label: '원본 데이터 반출' },
];

const allowedUsage = { status: 'allowed', message: '' };
const usagePolicies = {
  public: Object.fromEntries(sourceUsageOptions.map(option => [option.value, allowedUsage])),
  internal: {
    internalAnalysis: allowedUsage,
    aggregateAnalysis: allowedUsage,
    resultSharing: {
      status: 'conditional',
      message: '원본 데이터는 기관 내부의 승인된 사용자에게만 공유할 수 있습니다.',
    },
    externalPublication: {
      status: 'blocked',
      message: '내부 활용 데이터의 원본은 외부에 공개할 수 없습니다.',
    },
    rawExport: { status: 'blocked', message: '내부 활용 데이터의 원본은 반출할 수 없습니다.' },
  },
  restricted: {
    internalAnalysis: allowedUsage,
    aggregateAnalysis: allowedUsage,
    resultSharing: {
      status: 'conditional',
      message:
        '원본 데이터는 기관 내부의 승인된 사용자에게 제한된 분석 환경에서만 공유할 수 있습니다.',
    },
    externalPublication: {
      status: 'blocked',
      message: '반출 불가 데이터의 원본은 외부에 공개할 수 없습니다.',
    },
    rawExport: { status: 'blocked', message: '반출 불가 데이터의 원본은 반출할 수 없습니다.' },
  },
};

export function getSourceUsageRule(sensitivity, value) {
  return (
    usagePolicies[sensitivity]?.[value] ?? {
      status: 'blocked',
      message: '민감도 분류를 먼저 선택해 주세요.',
    }
  );
}

export function areSourceUsesAllowed(sensitivity, uses) {
  return (
    Array.isArray(uses) &&
    uses.length > 0 &&
    uses.every(
      value =>
        sourceUsageOptions.some(option => option.value === value) &&
        getSourceUsageRule(sensitivity, value).status !== 'blocked'
    )
  );
}
