import { create } from 'zustand';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import { useAuthStore } from './useAuthStore';
import { saveMissionAssignments } from '../pages/professor/students/assignments/missionAssignments';

export const useMissionAssignmentsStore = create(() => ({
  data: getMockDomain(),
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
