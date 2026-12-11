import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';
import { managementMissions } from '../pages/professor/missions/missionManagementData';
import {
  registerProfessorMission,
  setProfessorMissionVisibility,
  updateProfessorMission,
} from '../pages/professor/missions/missionRegistration';

function getActor() {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn) throw new Error('로그인 정보를 확인해 주세요.');
  return { role: auth.role, account: auth.profile?.username?.trim() || '', name: auth.name };
}

export const useProfessorMissionsStore = create(() => ({
  missions: getMockDomain().professorMissions ?? managementMissions,
  addMission: draft => {
    const actor = getActor();
    const id = crypto.randomUUID();
    mutateMockDomain(data =>
      registerProfessorMission(data, draft, actor, { id, createdAt: new Date().toISOString() })
    );
    return id;
  },
  setVisibility: (id, isPublic) => {
    const actor = getActor();
    mutateMockDomain(data => ({
      ...data,
      professorMissions: setProfessorMissionVisibility(
        data.professorMissions ?? managementMissions,
        id,
        isPublic,
        actor
      ),
    }));
  },
  updateMission: (id, draft) => {
    const actor = getActor();
    mutateMockDomain(data =>
      updateProfessorMission(data, id, draft, actor, new Date().toISOString())
    );
  },
}));

subscribeMockDomain(data =>
  useProfessorMissionsStore.setState({ missions: data.professorMissions ?? managementMissions })
);
