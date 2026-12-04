import { getQualityReference, getQualityReferenceDetail } from './missionQualityReview.js';
import { supportsProfilingCheck } from '../../../services/profiling/profilingTypes.js';

export function hasReviewTarget(result, column, check) {
  const profile = result?.profiles.find(item => item.name === column);
  return Boolean(
    profile &&
    (profile.checks ?? result.checks).includes(check) &&
    supportsProfilingCheck(profile, check)
  );
}

// Compare the exact evidence for this check; unrelated columns/checks and run IDs
// are deliberately excluded. Snapshots stay attached to the original judgment.
export function getQualityEvidence(result, column, check) {
  if (!hasReviewTarget(result, column, check)) return null;
  const profile = result.profiles.find(item => item.name === column);
  return {
    schema: 1,
    analysisVersion: result.analysisVersion ?? null,
    column,
    check,
    type: profile.type,
    typeFamily: profile.typeFamily ?? null,
    rowCount: result.rowCount,
    reference: getQualityReference(result, column, check).map(({ label, value, unit }) => ({
      label,
      value,
      unit: unit ?? '',
    })),
    distribution: getQualityReferenceDetail(result, column, check),
  };
}

export function sameQualityEvidence(left, right) {
  return Boolean(left && right && JSON.stringify(left) === JSON.stringify(right));
}

export function canEditQualityReview(issue, result) {
  return Boolean(
    result &&
    issue.reviewState !== 'superseded' &&
    (issue.validatedRunId ?? issue.runId) === result.id &&
    (issue.validatedVersionId ?? issue.versionId) === result.versionId &&
    hasReviewTarget(result, issue.column, issue.type)
  );
}
