import { qualityJudgments } from './missionQualityReview.js';
import {
  PROFILING_ANALYSIS_VERSION,
  supportsProfilingCheck,
} from '../../../services/profiling/profilingTypes.js';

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
export function findDuplicateQualityReview(issues = [], candidate, excludeId) {
  return issues.find(
    issue =>
      issue.id !== excludeId &&
      issue.runId === candidate.runId &&
      issue.versionId === candidate.versionId &&
      issue.column === candidate.column &&
      issue.type === candidate.type
  );
}

export function getPendingQualityDrafts(result, activeDraft, draftBank = {}) {
  if (!result) return [];
  const drafts = new Map();
  function collectBackup(draft) {
    if (draft?.runId !== result.id) return;
    collectBackup(draft.previousDraft);
    const context = qualityDraftContext(draft);
    if (!drafts.has(context)) drafts.set(context, draft);
  }
  Object.values(draftBank).forEach(draft => collectBackup(draft?.previousDraft));
  Object.values(draftBank).forEach(draft => {
    if (draft?.runId === result.id) drafts.set(qualityDraftContext(draft), draft);
  });
  collectBackup(activeDraft?.previousDraft);
  if (activeDraft?.runId === result.id) drafts.set(qualityDraftContext(activeDraft), activeDraft);
  return [...drafts.values()].filter(hasPendingQualityDraft);
}

export function getQualityHistoryGroups(issues, result) {
  return {
    current: issues.filter(
      issue => issue.runId === result.id && issue.versionId === result.versionId
    ),
    previous: issues.filter(
      issue => issue.runId !== result.id || issue.versionId !== result.versionId
    ),
  };
}

export function getReviewResultView(check) {
  return check === 'distribution' ? 'distribution' : 'result';
}

export function getReviewReadiness({ result, conditions, issues = [], activeDraft, draftBank }) {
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
  const pendingDrafts = getPendingQualityDrafts(result, activeDraft, draftBank);
  if (pendingDrafts.length)
    return {
      ...base,
      canComplete: false,
      reason: `미등록 판단 ${pendingDrafts.length}건을 등록하거나 삭제해 주세요.`,
      pendingDrafts,
    };
  if (!qualifiedCount)
    return {
      ...base,
      canComplete: false,
      reason: '현재 분석의 판단 근거를 1건 이상 등록해 주세요.',
    };
  return { ...base, canComplete: true, reason: '' };
}
