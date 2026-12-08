import { isAnalysisReviewTarget } from './missionReviewScope.js';
import { getQualityReference, getQualityReferenceDetail } from './missionQualityReview.js';
import { supportsProfilingCheck } from '../../../../services/profiling/profilingTypes.js';

export function hasReviewTarget(result, column, check) {
  if (isAnalysisReviewTarget(column, check))
    return Boolean(
      result?.columns.length &&
      result.checks.length &&
      result.profiles.some(profile => (profile.checks ?? result.checks).length)
    );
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
  if (isAnalysisReviewTarget(column, check))
    return {
      schema: 2,
      analysisVersion: result.analysisVersion ?? null,
      rowCount: result.rowCount,
      columns: [...result.columns].sort(),
      checks: [...result.checks].sort(),
      evidence: [...result.columns].sort().map(name => ({
        column: name,
        checks: [...result.checks]
          .sort()
          .filter(type => hasReviewTarget(result, name, type))
          .map(type => getQualityEvidence(result, name, type)),
      })),
    };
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

export function supersedeCoveredQualityReviews(issues, result) {
  const analysis = issues.findLast(
    issue => isAnalysisReviewTarget(issue.column, issue.type) && canEditQualityReview(issue, result)
  );
  if (!analysis) return issues;
  return issues.map(issue =>
    !isAnalysisReviewTarget(issue.column, issue.type) && canEditQualityReview(issue, result)
      ? { ...issue, reviewState: 'superseded', supersededBy: analysis.id }
      : issue
  );
}
