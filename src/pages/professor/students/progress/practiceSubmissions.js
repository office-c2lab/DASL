import { getProfessorPracticeRows, filterProfessorPracticeRows } from './practiceProgress.js';
import { getSubmittedArtifactSnapshot } from '../../../student/missions/submission/submissionArtifacts.js';

export const practiceReviewStatuses = {
  pending: { label: '검토 대기', className: 'text-warning' },
  reviewed: { label: '검토 완료', className: 'text-success' },
};

export const getSubmissionReviewStatus = row => (row.feedback?.trim() ? 'reviewed' : 'pending');

export function getProfessorSubmissionRows(data, actor, submissionState = {}) {
  if (actor.role !== 'professor') return [];
  return getProfessorPracticeRows(data, actor, (mission, student) => {
    const submission = submissionState.submissions?.[JSON.stringify([student.id, mission.id])]?.[0];
    return submission
      ? { status: 'submitted', hasSubmission: true, submittedAt: submission.submittedAt }
      : null;
  })
    .filter(row => ['submitted', 'reviewed'].includes(row.status) && row.submittedAt)
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
}

export function filterProfessorSubmissionRows(
  rows,
  { reviewStatus = 'all', missionId = '', query = '' } = {}
) {
  return filterProfessorPracticeRows(rows, { missionId, query }).filter(
    row => reviewStatus === 'all' || getSubmissionReviewStatus(row) === reviewStatus
  );
}

export function getProfessorSubmissionDetail(
  data,
  actor,
  studentId,
  missionId,
  submissionState = {}
) {
  const row = getProfessorSubmissionRows(data, actor, submissionState).find(
    item => item.student.id === studentId && item.mission.id === missionId
  );
  if (!row) return null;
  const checkpoint = data.studentPracticeSnapshots?.[row.id];
  const submissions = [
    ...(submissionState.submissions?.[row.id] ?? []),
    ...(checkpoint?.work?.submissionState?.submissions?.[row.id] ?? []),
  ];
  const submitted = submissions.find(item => item.submittedAt === row.submittedAt);
  return {
    row,
    submission: getSubmittedArtifactSnapshot(submitted, checkpoint) ?? null,
    legacyResult:
      (data.auxiliary?.results ?? []).find(
        item =>
          item.studentId === studentId &&
          item.missionId === missionId &&
          item.submittedAt === row.submittedAt
      ) ?? null,
  };
}
