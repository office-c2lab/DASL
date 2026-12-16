import { create } from 'zustand';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import { useAuthStore } from './useAuthStore';
import { savePracticeFeedback } from '../pages/professor/students/progress/practiceProgress';
import { getProfessorSubmissionRows } from '../pages/professor/students/progress/practiceSubmissions';
import { useStudentSubmissionStore } from './useStudentSubmissionStore';

function getLiveSubmissionProgress(mission, student) {
  const key = JSON.stringify([student.id, mission.id]);
  const submission = useStudentSubmissionStore.getState().submissions[key]?.[0];
  return submission
    ? { status: 'submitted', hasSubmission: true, submittedAt: submission.submittedAt }
    : null;
}

export const useMissionAssignmentsStore = create(() => ({
  data: getMockDomain(),
  saveFeedback: (studentId, missionId, content, submittedAt) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn) throw new Error('로그인 정보를 확인해 주세요.');
    const actor = { role: auth.role, account: auth.profile?.username?.trim() || '' };
    mutateMockDomain(data =>
      savePracticeFeedback(data, actor, studentId, missionId, content, {
        submittedAt,
        reviewedAt: new Date().toISOString(),
        getLiveProgress: getLiveSubmissionProgress,
      })
    );
  },
  saveFeedbackDraft: (studentId, missionId, content, submittedAt) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn || auth.role !== 'professor') return;
    const actor = { role: auth.role, account: auth.profile?.username?.trim() || '' };
    mutateMockDomain(data => {
      const row = getProfessorSubmissionRows(
        data,
        actor,
        useStudentSubmissionStore.getState()
      ).find(
        item =>
          item.student.id === studentId &&
          item.mission.id === missionId &&
          item.submittedAt === submittedAt
      );
      if (!row) throw new Error('검토 권한이 없습니다.');
      if (!row.submittedAt || row.submittedAt !== submittedAt)
        throw new Error('제출 결과가 변경되었습니다. 최신 결과를 확인한 후 다시 작성해 주세요.');
      return {
        ...data,
        practiceReviewDrafts: {
          ...data.practiceReviewDrafts,
          [row.id]: { content, professorAccount: actor.account, submittedAt },
        },
      };
    });
  },
}));
subscribeMockDomain(data => useMissionAssignmentsStore.setState({ data }));
