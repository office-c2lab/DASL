import { qualityJudgments } from './missionQualityReview.js';
import { PROFILING_ANALYSIS_VERSION, supportsProfilingCheck } from './profilingTypes.js';

export function isCurrentQualityReview(issue, result) {
  const profile = result?.profiles.find(item => item.name === issue.column);
  return Boolean(
    result &&
    issue.runId === result.id &&
    issue.versionId === result.versionId &&
    issue.notes?.trim() &&
    qualityJudgments.some(item => item.value === issue.judgment) &&
    profile &&
    (profile.checks ?? result.checks).includes(issue.type) &&
    supportsProfilingCheck(profile, issue.type)
  );
}
export function hasPendingQualityDraft(draft) {
  return Boolean(draft && (draft.notes?.trim() || draft.judgment || draft.editingIssueId));
}
export function qualityDraftContext(draft) {
  return JSON.stringify([
    draft.runId,
    draft.column ?? '',
    draft.type ?? '',
    draft.editingIssueId ?? 'new',
  ]);
}
export function getReviewReadiness({ result, conditions, issues = [], activeDraft }) {
  const qualifiedCount = result
    ? issues.filter(issue => isCurrentQualityReview(issue, result)).length
    : 0;
  const base = { qualifiedCount };
  if (!result || result.scope !== 'full' || result.analysisVersion !== PROFILING_ANALYSIS_VERSION)
    return { ...base, canComplete: false, reason: '현재 조건으로 프로파일링을 실행해 주세요.' };
  if (
    conditions &&
    ['columns', 'checks'].some(
      field =>
        conditions[field].length !== result[field].length ||
        conditions[field].some(value => !result[field].includes(value))
    )
  )
    return {
      ...base,
      canComplete: false,
      reason: '변경한 조건으로 프로파일링을 다시 실행해 주세요.',
    };
  if (activeDraft?.runId === result.id && hasPendingQualityDraft(activeDraft))
    return {
      ...base,
      canComplete: false,
      reason: '작성 중인 판단을 먼저 등록하거나 수정을 취소해 주세요.',
    };
  if (!qualifiedCount)
    return {
      ...base,
      canComplete: false,
      reason: '현재 분석의 판단 근거를 1건 이상 등록해 주세요.',
    };
  return { ...base, canComplete: true, reason: '' };
}
