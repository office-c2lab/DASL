import { getProfilingCompletion } from '../profiling/missionReviewState.js';

export const governanceCategories = [
  { value: 'identifier', label: '식별자' },
  { value: 'quasiIdentifier', label: '준식별자' },
  { value: 'sensitive', label: '민감정보' },
  { value: 'general', label: '일반정보' },
];
export const governanceOptions = [{ value: '', label: '미분류' }, ...governanceCategories];

export function isGovernanceCategory(value) {
  return governanceCategories.some(category => category.value === value);
}

export function getGovernanceSummary(columns, classifications = {}) {
  const counts = Object.fromEntries(governanceCategories.map(category => [category.value, 0]));
  for (const column of columns) {
    const value = classifications[column];
    if (isGovernanceCategory(value)) counts[value] += 1;
  }
  const classified = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return {
    counts,
    classified,
    total: columns.length,
    complete: columns.length > 0 && classified === columns.length,
  };
}

export function getCurrentGovernanceReview(dataset, versions = {}) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const review = versions[version?.id];
  if (
    !version ||
    !review ||
    review.fileAssetId !== version.fileAssetId ||
    review.columns.length !== version.columns.length ||
    review.columns.some((column, index) => column !== version.columns[index])
  )
    return null;
  return normalizeGovernanceReview(review);
}

export function getGovernanceAccess(context) {
  const { complete, reason } = getProfilingCompletion(context);
  return { allowed: complete, reason };
}

export function isGovernanceReviewComplete(review) {
  return Boolean(
    review?.completed && !review.editing && getGovernanceReadiness(review).canComplete
  );
}

export const governanceSensitivityOptions = [
  { value: 'public', label: '공개', description: '외부에 공개하고 활용할 수 있는 원본 데이터' },
  { value: 'internal', label: '내부 활용', description: '기관 내부 목적으로 활용하는 원본 데이터' },
  {
    value: 'restricted',
    label: '반출 불가',
    description: '민감정보 노출 등의 위험으로 외부 반출이 불가한 원본 데이터',
  },
];

export const governanceUsageOptions = [
  { value: 'internalAnalysis', label: '기관 내부 분석' },
  { value: 'aggregateAnalysis', label: '통계 및 집계 분석' },
  { value: 'resultSharing', label: '원본 데이터 내부 공유' },
  { value: 'externalPublication', label: '원본 데이터 외부 공개' },
  { value: 'rawExport', label: '원본 데이터 반출' },
];

const allowedUsage = { status: 'allowed', message: '' };
const usagePolicies = {
  public: Object.fromEntries(governanceUsageOptions.map(option => [option.value, allowedUsage])),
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

export function getGovernanceUsageRule(sensitivity, value) {
  return (
    usagePolicies[sensitivity]?.[value] ?? {
      status: 'blocked',
      message: '민감도 분류를 먼저 선택해 주세요.',
    }
  );
}

export function normalizeGovernanceDecision(decision) {
  return {
    ...decision,
    allowedUses: [...new Set(decision.allowedUses)].filter(
      value => getGovernanceUsageRule(decision.sensitivity, value).status !== 'blocked'
    ),
  };
}

export function normalizeGovernanceReview(review) {
  if (review?.decision?.allowedUses?.includes('aggregateLinkage')) {
    const cleanDecision = decision => ({
      ...decision,
      allowedUses: (decision.allowedUses ?? []).filter(value => value !== 'aggregateLinkage'),
    });
    return normalizeGovernanceReview({
      ...review,
      decision: cleanDecision(review.decision),
      ...(review.registered?.decision
        ? {
            registered: {
              ...review.registered,
              decision: cleanDecision(review.registered.decision),
            },
          }
        : {}),
      completed: false,
    });
  }
  if (!isGovernanceDecisionDraft(review?.decision)) return review;
  const decision = normalizeGovernanceDecision(review.decision);
  if (JSON.stringify(decision.allowedUses) === JSON.stringify(review.decision.allowedUses))
    return review;
  return {
    ...review,
    registered: getRegisteredGovernanceReview(review),
    decision,
    completed: false,
  };
}

export function isGovernanceDecisionDraft(decision) {
  return Boolean(
    decision &&
    (decision.sensitivity === '' ||
      governanceSensitivityOptions.some(option => option.value === decision.sensitivity)) &&
    Array.isArray(decision.allowedUses) &&
    decision.allowedUses.every(value =>
      governanceUsageOptions.some(option => option.value === value)
    ) &&
    typeof decision.rationale === 'string' &&
    decision.rationale.length <= 2000
  );
}

export function getGovernanceReadiness(review) {
  if (!review || !getGovernanceSummary(review.columns, review.classifications).complete)
    return {
      canComplete: false,
      reason: '모든 컬럼의 데이터 특성을 분류해 주세요.',
      field: 'classifications',
    };
  const decision = review.decision;
  if (!isGovernanceDecisionDraft(decision) || !decision.sensitivity)
    return { canComplete: false, reason: '민감도 분류를 선택해 주세요.', field: 'sensitivity' };
  if (
    decision.allowedUses.some(
      value => getGovernanceUsageRule(decision.sensitivity, value).status === 'blocked'
    )
  )
    return {
      canComplete: false,
      reason: '민감도에 맞게 활용 가능 범위를 다시 선택해 주세요.',
      field: 'allowedUses',
    };
  if (!decision.allowedUses.length)
    return { canComplete: false, reason: '활용 가능 범위를 선택해 주세요.', field: 'allowedUses' };
  if (!decision.rationale.trim())
    return { canComplete: false, reason: '판단 근거를 작성해 주세요.', field: 'rationale' };
  return { canComplete: true, reason: '' };
}

export function captureGovernanceRegistration(review) {
  return {
    classifications: { ...review.classifications },
    decision: structuredClone(review.decision),
  };
}

export function getRegisteredGovernanceReview(review) {
  if (isGovernanceDecisionDraft(review?.registered?.decision)) return review.registered;
  return review?.completed && isGovernanceDecisionDraft(review.decision)
    ? captureGovernanceRegistration(review)
    : null;
}

function sameGovernanceDecision(left, right) {
  const normalized = decision => ({
    sensitivity: decision.sensitivity,
    allowedUses: normalizeGovernanceDecision(decision).allowedUses.sort(),
    rationale: decision.rationale,
  });
  return JSON.stringify(normalized(left)) === JSON.stringify(normalized(right));
}

export function hasPendingGovernanceDecision(review) {
  const decision = review?.decision;
  if (!isGovernanceDecisionDraft(decision)) return false;
  const registered = getRegisteredGovernanceReview(review);
  if (registered) return !sameGovernanceDecision(decision, registered.decision);
  return Boolean(decision.sensitivity || decision.allowedUses.length || decision.rationale.trim());
}

export function restoreGovernanceDecision(review) {
  const registered = getRegisteredGovernanceReview(review);
  const decision = normalizeGovernanceDecision(
    registered?.decision ?? { sensitivity: '', allowedUses: [], rationale: '' }
  );
  const restored = { ...review, registered, decision, editing: false, completed: false };
  restored.completed = Boolean(
    registered &&
    getGovernanceReadiness(restored).canComplete &&
    getGovernanceReadiness({ ...restored, decision: registered.decision }).canComplete &&
    review.columns.every(
      column => review.classifications[column] === registered.classifications[column]
    )
  );
  return restored;
}
