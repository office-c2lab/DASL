import { dashboardUsesDataset, getDashboardError } from '../visualization/missionDashboard.js';

export function prepareStudentSubmission(
  state,
  key,
  savedDashboard,
  { artifacts, id, submittedAt }
) {
  const datasetId =
    savedDashboard?.datasetId ??
    savedDashboard?.dashboard?.datasetId ??
    savedDashboard?.runs?.[0]?.sourceSnapshot?.datasetId;
  const belongs = entry =>
    Boolean(entry && (!datasetId || dashboardUsesDataset(entry.savedDashboard, datasetId)));
  const revision = belongs(state.revisions?.[key]) ? state.revisions[key] : null;
  const report = revision?.report ?? state.drafts?.[key];
  const resultDashboard = revision?.savedDashboard ?? savedDashboard;
  if (
    belongs(state.edits?.[key]) ||
    (state.submissions?.[key]?.some(belongs) && !revision) ||
    (datasetId && report?.datasetId && report.datasetId !== datasetId) ||
    (artifacts && artifacts.dataset?.id !== datasetId) ||
    getSubmissionError(report, resultDashboard)
  )
    return null;
  const submission = {
    id,
    title: getSubmissionTitle({ savedDashboard: resultDashboard }),
    submittedAt,
    report: structuredClone(report),
    savedDashboard: structuredClone(resultDashboard),
    ...(artifacts ? { artifacts: structuredClone(artifacts) } : {}),
  };
  return {
    submissions: { ...state.submissions, [key]: [submission, ...(state.submissions?.[key] ?? [])] },
    revisions: Object.fromEntries(
      Object.entries(state.revisions ?? {}).filter(([entry]) => entry !== key || !revision)
    ),
    drafts: { ...state.drafts, [key]: structuredClone(report) },
  };
}

export const reportSharingOptions = [
  { value: 'public', label: '외부 공개 가능', choiceLabel: '공개 가능' },
  { value: 'internal', label: '내부 활용만 가능', choiceLabel: '내부 활용' },
  { value: 'restricted', label: '공유 및 반출 제한', choiceLabel: '반출 불가' },
];

export const emptyReport = {
  interpretation: '',
  implications: '',
  sharingDecision: '',
  sharingReason: '',
};

// Resolves the report that belongs to the selected dataset, newest work first.
export function getMissionReportState(state, key, datasetId) {
  const belongs = entry => Boolean(entry && dashboardUsesDataset(entry.savedDashboard, datasetId));
  const edit = belongs(state.edits?.[key]) ? state.edits[key] : null;
  const revision = belongs(state.revisions?.[key]) ? state.revisions[key] : null;
  const submitted = state.submissions?.[key]?.find(belongs);
  const draft = state.drafts?.[key]?.datasetId === datasetId ? state.drafts[key] : null;
  return {
    edit,
    revision,
    submitted,
    report: edit?.report ?? revision?.report ?? submitted?.report ?? draft ?? emptyReport,
  };
}

export const hasReportContent = report =>
  Object.keys(emptyReport).some(field => report?.[field]?.trim());

// The report keeps the dashboard version it was written against.
export function isReportOutdated(report, savedDashboard) {
  return Boolean(
    hasReportContent(report) &&
    report.dashboardSavedAt &&
    savedDashboard?.savedAt &&
    report.dashboardSavedAt !== savedDashboard.savedAt
  );
}

export function getSubmissionReviewState(submission, feedback) {
  if (!submission) return { id: 'unsubmitted', label: '제출 전' };
  return feedback?.content?.trim()
    ? { id: 'reviewed', label: '검토 완료' }
    : { id: 'pending', label: '검토 대기' };
}

export function formatSubmissionDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return '—';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(value))
    .replaceAll('-', '.');
}

export function getSubmissionEntryAccess({ savedDashboard, completedRun, submitted, report }) {
  if (submitted) return { allowed: true, reason: '' };
  if (!completedRun)
    return { allowed: false, reason: '데이터 분석을 완료하고 대시보드를 저장해 주세요.' };
  if (
    !savedDashboard?.dashboard?.widgets?.length ||
    savedDashboard.completedRunId !== completedRun.id
  )
    return { allowed: false, reason: '현재 분석 결과로 대시보드를 저장해 주세요.' };
  const error = getDashboardError(savedDashboard.dashboard, savedDashboard.runs ?? []);
  if (error) return { allowed: false, reason: `대시보드를 확인해 주세요. ${error}` };
  const reportError = getSubmissionError(report, savedDashboard);
  return { allowed: !reportError, reason: reportError, reportRequired: Boolean(reportError) };
}

export function getSubmissionTitle(submission) {
  const dashboard = submission?.savedDashboard?.dashboard;
  const heading = dashboard?.widgets?.find(
    widget => widget.type === 'heading' && widget.text?.trim()
  );
  return (
    submission?.title?.trim() ||
    heading?.text?.trim() ||
    dashboard?.title?.trim() ||
    '분석 보고서'
  ).replace(/\s+/g, ' ');
}

export function getSubmissionError(report, savedDashboard) {
  if (!savedDashboard?.dashboard?.widgets?.length)
    return '시각화 및 보고서 작성 단계에서 대시보드를 저장해 주세요.';
  if (!report?.interpretation?.trim()) return '분석 결과 해석을 작성해 주세요.';
  if (!report?.implications?.trim()) return '주요 시사점을 작성해 주세요.';
  if (!reportSharingOptions.some(option => option.value === report?.sharingDecision))
    return '분석 결과의 공유 및 반출 범위를 선택해 주세요.';
  if (!report?.sharingReason?.trim()) return '공유 및 반출 판단 사유를 작성해 주세요.';
  return '';
}
