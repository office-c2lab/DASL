import { isAnalysisReviewTarget, getAnalysisReviewTarget } from './missionReviewScope.js';
import {
  canEditQualityReview,
  getQualityEvidence,
  hasReviewTarget,
  sameQualityEvidence,
} from './missionReviewEvidence.js';
import { qualityJudgments } from './missionQualityReview.js';
import { isSourceSensitivity, areSourceUsesAllowed } from './missionSensitivity.js';
import {
  PROFILING_ANALYSIS_VERSION,
  supportsProfilingCheck,
} from '../../../../services/profiling/profilingTypes.js';

export function isCurrentQualityReview(issue, result) {
  const profile = result?.profiles.find(item => item.name === issue.column);
  const analysis = isAnalysisReviewTarget(issue.column, issue.type);
  return Boolean(
    result &&
    canEditQualityReview(issue, result) &&
    issue.reviewState !== 'needsReview' &&
    (!issue.evidence ||
      sameQualityEvidence(issue.evidence, getQualityEvidence(result, issue.column, issue.type))) &&
    issue.notes?.trim() &&
    ((issue.sourceSensitivity === undefined && issue.sourceAllowedUses === undefined) ||
      (isSourceSensitivity(issue.sourceSensitivity) &&
        areSourceUsesAllowed(issue.sourceSensitivity, issue.sourceAllowedUses))) &&
    qualityJudgments.some(item => item.value === issue.judgment) &&
    (analysis ||
      (profile &&
        (profile.checks ?? result.checks).includes(issue.type) &&
        supportsProfilingCheck(profile, issue.type)))
  );
}
// Saved judgments are shown in the same editor without creating an edit draft
// or invalidating completion merely because the panel was opened.
export function getQualityReviewEditor({ result, activeDraft, issues = [], readOnly = false }) {
  if (!result) return null;
  const active = activeDraft?.runId === result.id ? activeDraft : null;
  if (!readOnly && active && hasPendingQualityDraft(active)) return active;
  const saved =
    issues.findLast(
      issue =>
        isAnalysisReviewTarget(issue.column, issue.type) && canEditQualityReview(issue, result)
    ) ?? (readOnly ? issues.findLast(issue => canEditQualityReview(issue, result)) : null);
  if (saved)
    return {
      ...(isAnalysisReviewTarget(saved.column, saved.type)
        ? getAnalysisReviewTarget(result)
        : {
            column: saved.column,
            type: saved.type,
            columns: [saved.column],
            checks: [saved.type],
          }),
      runId: result.id,
      editingIssueId: saved.id,
      notes: saved.notes ?? '',
      judgment: saved.judgment ?? '',
      sourceSensitivity: saved.sourceSensitivity ?? '',
      sourceAllowedUses: saved.sourceAllowedUses ?? [],
      evidence: saved.evidence ?? getQualityEvidence(result, saved.column, saved.type),
      basisChanged: !isCurrentQualityReview(saved, result),
      previousDraft: active,
    };
  const target = getAnalysisReviewTarget(result);
  return {
    ...target,
    runId: result.id,
    notes: '',
    judgment: '',
    evidence: getQualityEvidence(result, target.column, target.type),
  };
}

// A draft is explicitly confirmed on submission; its preserved evidence may
// refer to the previous run and must not prevent registering a new judgment.
export function canRegisterQualityDraft(draft, result) {
  return Boolean(
    result &&
    draft?.runId === result.id &&
    isCurrentQualityReview(
      {
        ...draft,
        evidence: undefined,
        reviewState: 'valid',
        versionId: result.versionId,
        validatedRunId: result.id,
        validatedVersionId: result.versionId,
      },
      result
    )
  );
}
export function getQualityRegistrationReadiness({ result, draft, issues = [] }) {
  if (
    !result ||
    result.scope !== 'full' ||
    result.analysisVersion !== PROFILING_ANALYSIS_VERSION ||
    draft?.runId !== result.id ||
    !hasReviewTarget(result, draft.column, draft.type)
  )
    return {
      canRegister: false,
      reason: '현재 조건으로 프로파일링을 실행해 주세요.',
      field: 'scope',
    };
  if (
    findDuplicateQualityReview(
      issues,
      { ...draft, versionId: result.versionId },
      draft.editingIssueId
    )
  )
    return {
      canRegister: false,
      reason: '이미 등록된 판단이 있습니다. 등록된 판단을 수정해 주세요.',
      field: 'duplicate',
    };
  if (!isSourceSensitivity(draft.sourceSensitivity))
    return {
      canRegister: false,
      reason: '원본 데이터 민감도 분류를 선택해 주세요.',
      field: 'sourceSensitivity',
    };
  if (!areSourceUsesAllowed(draft.sourceSensitivity, draft.sourceAllowedUses))
    return {
      canRegister: false,
      reason: '민감도에 맞는 원본 데이터 활용 범위를 선택해 주세요.',
      field: 'sourceAllowedUses',
    };
  if (!qualityJudgments.some(item => item.value === draft.judgment))
    return { canRegister: false, reason: '품질 판단 결과를 선택해 주세요.', field: 'judgment' };
  if (!draft.notes?.trim())
    return { canRegister: false, reason: '판단 근거를 작성해 주세요.', field: 'notes' };
  if (!canRegisterQualityDraft(draft, result))
    return {
      canRegister: false,
      reason: '현재 분석 범위와 작성 내용을 확인해 주세요.',
      field: 'scope',
    };
  return { canRegister: true, reason: '', field: null };
}

export function hasPendingQualityDraft(draft) {
  return Boolean(
    draft &&
    (draft.notes?.trim() ||
      draft.judgment ||
      draft.sourceSensitivity ||
      draft.sourceAllowedUses?.length ||
      draft.editingIssueId)
  );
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
      issue.reviewState !== 'superseded' &&
      (issue.validatedRunId ?? issue.runId) === candidate.runId &&
      (issue.validatedVersionId ?? issue.versionId) === candidate.versionId &&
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
    current: issues.filter(issue => isCurrentQualityReview(issue, result)),
    previous: issues.filter(issue => !isCurrentQualityReview(issue, result)),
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
  const pendingDrafts = getPendingQualityDrafts(result, activeDraft, draftBank).filter(draft =>
    hasReviewTarget(result, draft.column, draft.type)
  );
  if (pendingDrafts.length)
    return {
      ...base,
      canComplete: false,
      reason: '판단 작성에서 작성 중인 내용을 등록하거나 작성을 취소해 주세요.',
      pendingDrafts,
    };
  const needsReviewCount = issues.filter(
    issue => canEditQualityReview(issue, result) && !isCurrentQualityReview(issue, result)
  ).length;
  if (needsReviewCount)
    return {
      ...base,
      canComplete: false,
      reason: `분석 근거가 변경된 판단 ${needsReviewCount}건을 재검토해 주세요.`,
    };
  if (!qualifiedCount)
    return {
      ...base,
      canComplete: false,
      reason: '현재 분석의 판단 근거를 1건 이상 등록해 주세요.',
    };
  return { ...base, canComplete: true, reason: '' };
}

// Shared stage completion for review UI, navigation guards, and dataset progress.
export function getProfilingCompletion({
  dataset,
  result,
  conditions,
  issues = [],
  completed,
  activeDraft,
  draftBank,
}) {
  if (!dataset) return { complete: false, reason: '실습에 사용할 데이터셋을 먼저 선택해 주세요.' };
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (
    !version ||
    !result ||
    result.scope !== 'full' ||
    result.analysisVersion !== PROFILING_ANALYSIS_VERSION ||
    result.versionId !== version.id ||
    result.fileAssetId !== version.fileAssetId
  )
    return {
      complete: false,
      reason: '현재 데이터로 프로파일링한 뒤 종합 품질 평가를 완료해 주세요.',
    };
  if (
    conditions &&
    ['columns', 'checks'].some(
      field =>
        conditions[field].length !== result[field].length ||
        conditions[field].some(value => !result[field].includes(value))
    )
  )
    return { complete: false, reason: '변경한 조건으로 프로파일링을 다시 실행해 주세요.' };
  if (
    completed?.runId !== result.id ||
    !issues.some(
      issue =>
        isAnalysisReviewTarget(issue.column, issue.type) && isCurrentQualityReview(issue, result)
    ) ||
    !getReviewReadiness({ result, conditions, issues, activeDraft, draftBank }).canComplete
  )
    return { complete: false, reason: '현재 프로파일링의 종합 품질 평가를 완료해 주세요.' };
  return { complete: true, reason: '' };
}
