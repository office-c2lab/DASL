import { getDashboardError } from '../visualization/missionDashboard.js';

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
  if (!reportSharingOptions.some(option => option.value === report?.sharingDecision))
    return '분석 결과의 공유 및 반출 범위를 선택해 주세요.';
  if (!report?.sharingReason?.trim()) return '공유 및 반출 판단 사유를 작성해 주세요.';
  return '';
}
