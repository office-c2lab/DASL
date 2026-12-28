import {
  sourceUsageOptions as governanceUsageOptions,
  getSourceUsageRule as getGovernanceUsageRule,
} from '../profiling/missionSensitivity.js';
import { sourceSensitivityOptions as governanceSensitivityOptions } from '../profiling/missionSensitivity.js';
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

export { sourceSensitivityOptions as governanceSensitivityOptions } from '../profiling/missionSensitivity.js';

export {
  sourceUsageOptions as governanceUsageOptions,
  getSourceUsageRule as getGovernanceUsageRule,
} from '../profiling/missionSensitivity.js';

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
