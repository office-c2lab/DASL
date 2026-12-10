import { getDashboardError } from '../visualization/missionDashboard.js';

export const emptyReport = { interpretation: '', implications: '' };

export function getSubmissionEntryAccess({ savedDashboard, completedRun, submitted }) {
  if (submitted) return { allowed: true, reason: '' };
  if (!completedRun)
    return { allowed: false, reason: '데이터 분석을 완료하고 시각화 및 대시보드를 저장해 주세요.' };
  if (
    !savedDashboard?.dashboard?.widgets?.length ||
    savedDashboard.completedRunId !== completedRun.id
  )
    return { allowed: false, reason: '현재 분석 결과로 시각화 및 대시보드를 저장해 주세요.' };
  const error = getDashboardError(savedDashboard.dashboard, savedDashboard.runs ?? []);
  return { allowed: !error, reason: error ? `시각화 및 대시보드를 확인해 주세요. ${error}` : '' };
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
    return '시각화 및 대시보드 단계에서 대시보드를 저장해 주세요.';
  if (!report?.interpretation?.trim()) return '분석 결과 해석을 작성해 주세요.';
  if (!report?.implications?.trim()) return '주요 시사점을 작성해 주세요.';
  return '';
}
