import { missionStatusStyles } from '../../../../components/status/missionStatusStyles.js';
import { getProfessorPracticeRows, filterProfessorPracticeRows } from './practiceProgress.js';
import { getSubmittedArtifactSnapshot } from '../../../student/missions/submission/submissionArtifacts.js';
import { getActiveProfessor } from '../../../admin/users/userAccess.js';
import { managementMissions } from '../../missions/missionManagementData.js';

export const practiceReviewStatuses = {
  pending: missionStatusStyles.pending,
  reviewed: missionStatusStyles.reviewed,
};

export const getSubmissionReviewStatus = row => (row.feedback?.trim() ? 'reviewed' : 'pending');

export function getProfessorSubmissionMissions(data, actor, rows) {
  if (!getActiveProfessor(data, actor)) return [];
  return (data.professorMissions ?? managementMissions)
    .filter(mission => mission.ownerAccount === actor.account)
    .map(mission => {
      const submissions = rows.filter(row => row.mission.id === mission.id);
      return {
        ...mission,
        studentCount: new Set(submissions.map(row => row.student.id)).size,
        submissionCount: submissions.length,
      };
    });
}

export function getProfessorSubmissionRows(data, actor, submissionState = {}) {
  if (actor.role !== 'professor') return [];
  const current = getProfessorPracticeRows(data, actor, (mission, student) => {
    const submission = submissionState.submissions?.[JSON.stringify([student.id, mission.id])]?.[0];
    return submission
      ? { status: 'submitted', hasSubmission: true, submittedAt: submission.submittedAt }
      : null;
  })
    .filter(row => ['submitted', 'reviewed'].includes(row.status) && row.submittedAt)
    .map(row => ({
      ...row,
      roundNumber: data.studentPracticeRounds?.[row.id]?.currentNumber ?? 1,
    }));
  if (!getActiveProfessor(data, actor)) return [];
  const archives = Object.entries(data.studentPracticeRounds ?? {}).flatMap(([key, round]) => {
    let studentId, missionId;
    try {
      [studentId, missionId] = JSON.parse(key);
    } catch {
      return [];
    }
    const student = data.users.find(user => user.id === studentId && user.role === 'student');
    const mission = (data.professorMissions ?? managementMissions).find(
      item => item.id === missionId && item.ownerAccount === actor.account
    );
    if (!student || !mission) return [];
    return round.history.map(archive => ({
      id: JSON.stringify([studentId, missionId, archive.number]),
      student,
      mission,
      roundNumber: archive.number,
      archive,
      status: archive.review?.content?.trim() ? 'reviewed' : 'submitted',
      submittedAt: archive.submittedAt,
      feedback: archive.review?.content,
      reviewedAt: archive.review?.reviewedAt,
    }));
  });
  return [...current, ...archives].sort((a, b) =>
    String(b.submittedAt).localeCompare(String(a.submittedAt))
  );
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
    item =>
      item.student.id === studentId &&
      item.mission.id === missionId &&
      (!submissionState.roundNumber || item.roundNumber === submissionState.roundNumber)
  );
  if (!row) return null;
  if (row.archive) return { row, submission: row.archive.submission, legacyResult: null };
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
