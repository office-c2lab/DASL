import { isAnalysisReviewTarget, getAnalysisReviewTarget } from './missionReviewScope.js';
import {
  getQualityEvidence,
  hasReviewTarget,
  sameQualityEvidence,
  supersedeCoveredQualityReviews,
} from './missionReviewEvidence.js';
import {
  getPendingQualityDrafts,
  getReviewReadiness,
  qualityDraftContext,
} from './missionReviewState.js';

export function reconcileQualityReview({
  previous,
  result,
  issues = [],
  activeDraft,
  draftBank = {},
  completed,
}) {
  const nextIssues = issues.map(issue => {
    const originalEvidence =
      issue.evidence ??
      (previous &&
      (issue.validatedRunId ?? issue.runId) === previous.id &&
      (issue.validatedVersionId ?? issue.versionId) === previous.versionId
        ? getQualityEvidence(previous, issue.column, issue.type)
        : null);
    const nextEvidence = getQualityEvidence(result, issue.column, issue.type);
    const unchanged = sameQualityEvidence(originalEvidence, nextEvidence);
    return {
      ...issue,
      ...(originalEvidence ? { evidence: originalEvidence } : {}),
      validatedRunId: result.id,
      validatedVersionId: result.versionId,
      reviewState: !nextEvidence ? 'inactive' : unchanged ? 'valid' : 'needsReview',
    };
  });

  // Historical executions may already contain multiple judgments for one target.
  // Keep their snapshots, but only the latest judgment participates in totals.
  const latest = new Map();
  for (let index = nextIssues.length - 1; index >= 0; index -= 1) {
    const issue = nextIssues[index];
    if (!hasReviewTarget(result, issue.column, issue.type)) continue;
    const target = JSON.stringify([issue.column, issue.type]);
    if (latest.has(target))
      nextIssues[index] = { ...issue, reviewState: 'superseded', supersededBy: latest.get(target) };
    else latest.set(target, issue.id);
  }

  const currentIssues = supersedeCoveredQualityReviews(nextIssues, result);

  // Move every unregistered draft, including hidden targets and edit backups,
  // to the new execution. Never turn a draft into a registered judgment.
  const pending = getPendingQualityDrafts(previous, activeDraft, draftBank);
  const originals = new Map(pending.map(draft => [qualityDraftContext(draft), draft]));
  function move(draft) {
    if (!draft || !previous || draft.runId !== previous.id) return null;
    const original = originals.get(qualityDraftContext(draft)) ?? draft;
    const evidence =
      original.evidence ?? getQualityEvidence(previous, original.column, original.type);
    const current = getQualityEvidence(result, original.column, original.type);
    return {
      ...original,
      ...(isAnalysisReviewTarget(original.column, original.type)
        ? getAnalysisReviewTarget(result)
        : {}),
      runId: result.id,
      evidence,
      basisChanged: !sameQualityEvidence(evidence, current),
      unavailable:
        !hasReviewTarget(result, original.column, original.type) ||
        Boolean(
          original.editingIssueId &&
          currentIssues.find(issue => issue.id === original.editingIssueId)?.reviewState ===
            'superseded'
        ),
      previousDraft: original.previousDraft ? move(original.previousDraft) : null,
    };
  }
  const nextBank = Object.fromEntries(
    Object.entries(draftBank).filter(([, draft]) => draft?.runId !== previous?.id)
  );
  pending.forEach(draft => {
    const moved = move(draft);
    nextBank[qualityDraftContext(moved)] = moved;
  });
  const movedActive = activeDraft?.runId === previous?.id ? move(activeDraft) : null;
  const nextActive = movedActive && !movedActive.unavailable ? movedActive : null;
  const ready = getReviewReadiness({
    result,
    issues: currentIssues,
    activeDraft: nextActive,
    draftBank: nextBank,
  });
  return {
    issues: currentIssues,
    draftBank: nextBank,
    activeDraft: nextActive,
    review: completed?.runId === previous?.id && ready.canComplete ? { runId: result.id } : null,
    started: Boolean(nextIssues.length || pending.length),
  };
}
