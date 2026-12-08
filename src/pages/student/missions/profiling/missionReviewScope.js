// A distinct scope keeps whole-analysis judgments separate from older
// column/check judgments without rewriting their saved evidence.
export const ANALYSIS_REVIEW_COLUMN = '__analysis__';
export const ANALYSIS_REVIEW_CHECK = 'analysis';

export function isAnalysisReviewTarget(column, check) {
  return column === ANALYSIS_REVIEW_COLUMN && check === ANALYSIS_REVIEW_CHECK;
}

export function getAnalysisReviewTarget(result) {
  return {
    scope: 'analysis',
    column: ANALYSIS_REVIEW_COLUMN,
    type: ANALYSIS_REVIEW_CHECK,
    columns: [...result.columns],
    checks: [...result.checks],
  };
}
