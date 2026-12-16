import { toast } from 'sonner';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentDashboardStore } from '../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { v4 as uuidv4 } from 'uuid';
import { startNextPracticeRound } from '../pages/student/missions/rounds/missionRounds';
import { useStudentRoundSelectionStore } from '../stores/useStudentRoundSelectionStore';
import { managementMissions } from '../pages/professor/missions/missionManagementData';
import { getMissionPracticeState } from '../pages/student/missions/shared/missionProgress';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import {
  saveStudentCheckpoint,
  hasStudentMissionWork,
  mergeRestoredMissionWork,
  replaceRestoredMissionWork,
} from '../pages/student/missions/shared/practiceCheckpoint';

const stores = {
  missionState: useStudentMissionStore,
  analysisState: useStudentAnalysisStore,
  dashboardState: useStudentDashboardStore,
  submissionState: useStudentSubmissionStore,
};
const getWork = () =>
  Object.fromEntries(Object.entries(stores).map(([name, store]) => [name, store.getState()]));

export function saveStudentPracticeCheckpoint(missionId, step) {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'student')
    throw new Error('학생 로그인 정보를 확인해 주세요.');
  const actor = { role: auth.role, account: auth.profile?.username ?? '' };
  const selectedData = getMockDomain();
  const selectedStudent = selectedData.users.find(
    user => user.role === 'student' && user.username === actor.account
  );
  const selectedKey = JSON.stringify([selectedStudent?.id, missionId]);
  const selectedNumber = useStudentRoundSelectionStore.getState().selections[selectedKey];
  if (
    selectedData.studentPracticeRounds?.[selectedKey]?.history.some(
      item => item.number === selectedNumber
    )
  )
    return;
  const work = getWork();
  mutateMockDomain(data => {
    const student = data.users.find(
      user => user.role === 'student' && user.username === actor.account && user.status === 'active'
    );
    const mission = (data.professorMissions ?? managementMissions).find(
      item => item.id === missionId
    );
    if (!student || !mission) throw new Error('저장할 학생 또는 미션을 찾을 수 없습니다.');
    const key = JSON.stringify([student.id, missionId]);
    const resetId = data.practiceWorkResets?.[key];
    if (resetId && sessionStorage.getItem(`dasl.practiceReset:${key}`) !== resetId)
      throw new Error('실습 회차가 변경되었습니다. 새로고침 후 최신 회차에서 계속해 주세요.');
    const datasets = Array.isArray(mission.datasetIds)
      ? data.datasets.filter(dataset => dataset.active && mission.datasetIds.includes(dataset.id))
      : getMissionDatasets(missionId, data.datasets);
    const progress = getMissionPracticeState(
      { ...mission, status: 'notStarted' },
      student.id,
      datasets,
      work.missionState,
      work.analysisState,
      work.submissionState
    );
    return saveStudentCheckpoint(
      data,
      actor,
      missionId,
      step,
      work,
      progress,
      new Date().toISOString()
    );
  });
}

export function startNewStudentPracticeRound(missionId, expectedNumber) {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'student')
    throw new Error('학생 로그인 정보를 확인해 주세요.');
  restoreStudentPracticeCheckpoint(missionId);
  mutateMockDomain(data =>
    startNextPracticeRound(
      data,
      { role: auth.role, account: auth.profile?.username ?? '' },
      missionId,
      getWork(),
      { expectedNumber, now: new Date().toISOString(), resetId: uuidv4() }
    )
  );
  restoreStudentPracticeCheckpoint(missionId);
  const updated = getMockDomain();
  const student = updated.users.find(
    user => user.role === 'student' && user.username === auth.profile?.username
  );
  if (student)
    useStudentRoundSelectionStore
      .getState()
      .selectRound(
        student.id,
        missionId,
        updated.studentPracticeRounds[JSON.stringify([student.id, missionId])].currentNumber
      );
}

export function savePracticeBeforeNavigation(event, missionId, step) {
  try {
    saveStudentPracticeCheckpoint(missionId, step);
  } catch (error) {
    event.preventDefault();
    toast.error(error.message || '실습을 저장하지 못했습니다. 다시 시도해 주세요.');
  }
}

export function restoreStudentPracticeCheckpoint(missionId) {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'student') return;
  const data = getMockDomain();
  const student = data.users.find(
    user =>
      user.role === 'student' &&
      user.status === 'active' &&
      user.username === auth.profile?.username
  );
  if (!student) return;
  const key = JSON.stringify([student.id, missionId]);
  const resetId = data.practiceWorkResets?.[key];
  const markerKey = `dasl.practiceReset:${key}`;
  const needsReset = Boolean(resetId && sessionStorage.getItem(markerKey) !== resetId);
  if (!needsReset && hasStudentMissionWork(getWork(), student.id, missionId)) return;
  const saved = data.studentPracticeSnapshots?.[JSON.stringify([student.id, missionId])];
  if (!saved) return;
  for (const [name, store] of Object.entries(stores))
    store.setState(
      needsReset
        ? replaceRestoredMissionWork(
            store.getState(),
            saved.work[name] ?? {},
            student.id,
            missionId
          )
        : mergeRestoredMissionWork(store.getState(), saved.work[name] ?? {})
    );
  if (needsReset) sessionStorage.setItem(markerKey, resetId);
}

export function restorePendingStudentPracticeResets() {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'student') return;
  const studentId = auth.profile?.userId;
  const data = getMockDomain();
  for (const [key, resetId] of Object.entries(data.practiceWorkResets ?? {})) {
    const [ownerId, missionId] = JSON.parse(key);
    if (ownerId === studentId && sessionStorage.getItem(`dasl.practiceReset:${key}`) !== resetId)
      restoreStudentPracticeCheckpoint(missionId);
  }
}
