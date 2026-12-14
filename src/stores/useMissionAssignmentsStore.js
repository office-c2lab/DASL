import { create } from 'zustand';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import { useAuthStore } from './useAuthStore';
import { saveMissionAssignments } from '../pages/professor/students/assignments/missionAssignments';
import {
  getProfessorPracticeRows,
  savePracticeFeedback,
} from '../pages/professor/students/progress/practiceProgress';
import { useStudentSubmissionStore } from './useStudentSubmissionStore';

export const useMissionAssignmentsStore = create(() => ({
  data: getMockDomain(),
  saveFeedback: (studentId, missionId, content, submittedAt) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn) throw new Error('로그인 정보를 확인해 주세요.');
    const actor = { role: auth.role, account: auth.profile?.username?.trim() || '' };
    const key = JSON.stringify([studentId, missionId]);
    mutateMockDomain(data =>
      savePracticeFeedback(data, actor, studentId, missionId, content, {
        submittedAt,
        reviewedAt: new Date().toISOString(),
        getLiveProgress: () => {
          const submission = useStudentSubmissionStore.getState().submissions[key]?.[0];
          return submission
            ? { status: 'submitted', hasSubmission: true, submittedAt: submission.submittedAt }
            : null;
        },
      })
    );
  },
  saveFeedbackDraft: (studentId, missionId, content, submittedAt) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn || auth.role !== 'professor') return;
    const key = JSON.stringify([studentId, missionId]);
    const actor = { role: auth.role, account: auth.profile?.username?.trim() || '' };
    mutateMockDomain(data => {
      if (!getProfessorPracticeRows(data, actor).some(row => row.id === key))
        throw new Error('검토 권한이 없습니다.');
      return {
        ...data,
        practiceReviewDrafts: {
          ...data.practiceReviewDrafts,
          [key]: { content, professorAccount: actor.account, submittedAt },
        },
      };
    });
  },
  saveAssignments: (missionId, studentIds, expectedStudentIds) => {
    const auth = useAuthStore.getState();
    if (!auth.isLoggedIn) throw new Error('로그인 정보를 확인해 주세요.');
    const actor = { role: auth.role, account: auth.profile?.username?.trim() || '' };
    mutateMockDomain(data =>
      saveMissionAssignments(data, actor, missionId, studentIds, {
        expectedStudentIds,
        assignedAt: new Date().toISOString(),
      })
    );
  },
}));
subscribeMockDomain(data => useMissionAssignmentsStore.setState({ data }));
