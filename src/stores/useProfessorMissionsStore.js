import { v4 as uuidv4 } from "uuid";
import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { useStudentSubmissionStore } from './useStudentSubmissionStore';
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
  deleteProfessorMission,
} from '../pages/professor/missions/missionRegistration';

function getActor() {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn) throw new Error('로그인 정보를 확인해 주세요.');
  return { role: auth.role, account: auth.profile?.username?.trim() || '', name: auth.name };
}

export const useProfessorMissionsStore = create(() => ({
  missions: getMockDomain().professorMissions ?? managementMissions,
  addMission: (draft, { copyFrom } = {}) => {
    const actor = getActor();
    const id = uuidv4();
    mutateMockDomain(data =>
      registerProfessorMission(data, draft, actor, {
        id,
        createdAt: new Date().toISOString(),
        copyFrom,
      })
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
  deleteMission: id => {
    const actor = getActor();
    mutateMockDomain(data =>
      deleteProfessorMission(data, id, actor, useStudentSubmissionStore.getState().submissions)
    );
  },
}));

subscribeMockDomain(data =>
  useProfessorMissionsStore.setState({ missions: data.professorMissions ?? managementMissions })
);
