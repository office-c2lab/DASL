import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudentMissionStore } from '../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../stores/useStudentAnalysisStore';
import { useStudentDashboardStore } from '../stores/useStudentDashboardStore';
import { useStudentSubmissionStore } from '../stores/useStudentSubmissionStore';
import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { useStudentRoundSelectionStore } from '../stores/useStudentRoundSelectionStore';
import { getStudentPracticeMission } from '../pages/student/missions/shared/studentMissionCatalog';
import { ensureMockStudentIdentity } from './mockStudentIdentity';
import { getMissionPracticeState } from '../pages/student/missions/shared/missionProgress';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData';
import { prepareStudentSubmission } from '../pages/student/missions/submission/missionSubmission';
import {
  getPracticeRoundState,
  startNextPracticeRound,
} from '../pages/student/missions/rounds/missionRounds';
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

function getPracticeActor() {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'student')
    throw new Error('학생 로그인 정보를 확인해 주세요.');
  const account = auth.profile?.username?.trim();
  if (!account) throw new Error('학생 계정 정보를 확인할 수 없습니다. 다시 로그인해 주세요.');
  const studentId = ensureMockStudentIdentity({ role: auth.role, name: auth.name }, account, {
    studentId: auth.profile.userId,
  });
  if (!auth.profile.userId)
    throw new Error('학생 실습 정보를 다시 연결하려면 새로고침 후 계속해 주세요.');
  if (studentId !== auth.profile.userId)
    throw new Error('학생 실습 정보가 변경되었습니다. 다시 로그인해 주세요.');
  return { role: auth.role, account };
}

export function finishStudentPracticeRound(missionId, expectedNumber) {
  completeStudentPracticeRound(missionId, expectedNumber);
}

export function submitAndFinishStudentPracticeRound(missionId, expectedNumber, options) {
  completeStudentPracticeRound(missionId, expectedNumber, options);
}

function completeStudentPracticeRound(missionId, expectedNumber, submissionOptions) {
  const actor = getPracticeActor();
  const work = getWork();
  let studentId;
  let nextNumber;
  mutateMockDomain(data => {
    const student = data.users.find(
      user => user.role === 'student' && user.username === actor.account && user.status === 'active'
    );
    if (!student) throw new Error('학생 로그인 정보를 확인해 주세요.');
    studentId = student.id;
    const key = JSON.stringify([studentId, missionId]);
    const round = getPracticeRoundState(data, studentId, missionId);
    const selectedNumber = useStudentRoundSelectionStore.getState().selections[key];
    if (round.history.some(item => item.number === selectedNumber))
      throw new Error('이미 종료한 회차입니다. 현재 실습을 확인해 주세요.');
    const resetId = data.practiceWorkResets?.[key];
    if (resetId && sessionStorage.getItem(`dasl.practiceReset:${key}`) !== resetId)
      throw new Error('실습 정보가 변경되었습니다. 새로고침 후 계속해 주세요.');
    let roundWork = work;
    if (submissionOptions) {
      const patch = prepareStudentSubmission(
        work.submissionState,
        key,
        submissionOptions.savedDashboard,
        {
          artifacts: submissionOptions.artifacts,
          id: uuidv4(),
          submittedAt: new Date().toISOString(),
        }
      );
      if (!patch) throw new Error('보고서의 필수 항목과 제출 상태를 확인해 주세요.');
      roundWork = { ...work, submissionState: { ...work.submissionState, ...patch } };
    }
    const next = startNextPracticeRound(data, actor, missionId, roundWork, {
      expectedNumber,
      now: new Date().toISOString(),
      resetId: uuidv4(),
    });
    nextNumber = getPracticeRoundState(next, studentId, missionId).currentNumber;
    return next;
  });
  restoreStudentPracticeCheckpoint(missionId);
  useStudentRoundSelectionStore.getState().selectRound(studentId, missionId, nextNumber);
}

export function saveStudentPracticeCheckpoint(missionId, step) {
  const actor = getPracticeActor();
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
    const mission = getStudentPracticeMission(data, missionId);
    if (!student) throw new Error('학생 실습 정보를 확인할 수 없습니다. 다시 로그인해 주세요.');
    if (!mission) throw new Error('저장할 미션을 찾을 수 없습니다.');
    const key = JSON.stringify([student.id, missionId]);
    const resetId = data.practiceWorkResets?.[key];
    if (resetId && sessionStorage.getItem(`dasl.practiceReset:${key}`) !== resetId)
      throw new Error('실습 정보가 변경되었습니다. 새로고침 후 계속해 주세요.');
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
