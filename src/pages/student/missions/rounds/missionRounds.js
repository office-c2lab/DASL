import { managementMissions } from '../../../professor/missions/missionManagementData.js';
import { missionSteps } from '../shared/studentMissionData.js';
import { sliceStudentMissionWork } from '../shared/practiceCheckpoint.js';
import { resolveStudentMissionContent } from '../shared/missionObjectives.js';
import { getSubmittedArtifactSnapshot } from '../submission/submissionArtifacts.js';
import { getSavedPracticeFeedback } from '../../../professor/students/progress/practiceFeedback.js';
import { getMissionDatasets } from '../dataset/studentMissionDatasetData.js';

export function getPracticeRoundState(data, studentId, missionId) {
  return (
    data.studentPracticeRounds?.[JSON.stringify([studentId, missionId])] ?? {
      currentNumber: 1,
      startedAt: null,
      history: [],
    }
  );
}

export function getRoundMissionDefinition(example, registered, round) {
  if (!example && !registered) return null;
  const mission = resolveStudentMissionContent(
    example ?? {
      ...registered,
      status: 'notStarted',
      completedSteps: 0,
      totalSteps: missionSteps.length,
    },
    registered
  );
  return round.currentNumber > 1
    ? {
        ...mission,
        status: 'notStarted',
        completedSteps: 0,
        submittedAt: undefined,
        feedback: undefined,
      }
    : mission;
}

export function getCurrentRoundSubmission(data, studentId, missionId, work = {}) {
  const key = JSON.stringify([studentId, missionId]);
  const checkpoint = data.studentPracticeSnapshots?.[key];
  const candidates = [
    ...(work.submissionState?.submissions?.[key] ?? []),
    ...(checkpoint?.work?.submissionState?.submissions?.[key] ?? []),
  ].sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  return getSubmittedArtifactSnapshot(candidates[0], checkpoint) ?? null;
}

export function getArchivedRoundWork(archive, studentId, missionId) {
  if (archive.work) return archive.work;
  const key = JSON.stringify([studentId, missionId]);
  const work = sliceStudentMissionWork({}, studentId, missionId);
  const submission = archive.submission;
  const datasetId =
    submission.artifacts?.dataset?.id ??
    submission.savedDashboard?.runs?.[0]?.sourceSnapshot?.datasetId;
  if (datasetId) work.missionState.datasetSelections = { [studentId]: { [missionId]: datasetId } };
  work.submissionState.submissions[key] = [submission];
  work.submissionState.drafts[key] = submission.report;
  if (submission.savedDashboard) work.dashboardState.saved[key] = submission.savedDashboard;
  return work;
}

export function getArchivedStudentResults(data, studentId) {
  return Object.entries(data.studentPracticeRounds ?? {}).flatMap(([key, round]) => {
    let ownerId;
    try {
      [ownerId] = JSON.parse(key);
    } catch {
      return [];
    }
    if (ownerId !== studentId) return [];
    return round.history.map(item => ({
      ...item.mission,
      roundNumber: item.number,
      archived: true,
      status: item.review?.content?.trim() ? 'reviewed' : 'submitted',
      submittedAt: item.submittedAt,
      feedback: item.review,
    }));
  });
}

export function startNextPracticeRound(
  data,
  actor,
  missionId,
  work,
  { expectedNumber, now, resetId }
) {
  const student = data.users.find(
    user => user.role === 'student' && user.username === actor.account && user.status === 'active'
  );
  if (actor.role !== 'student' || !student) throw new Error('학생 로그인 정보를 확인해 주세요.');
  const mission = (data.professorMissions ?? managementMissions).find(
    item => item.id === missionId
  );
  if (!mission) throw new Error('미션을 찾을 수 없습니다.');
  const key = JSON.stringify([student.id, missionId]);
  const round = getPracticeRoundState(data, student.id, missionId);
  if (round.currentNumber !== expectedNumber)
    throw new Error('실습 회차가 변경되었습니다. 최신 회차를 확인해 주세요.');
  const submission = getCurrentRoundSubmission(data, student.id, missionId, work);
  if (!submission)
    throw new Error('현재 회차의 실습 결과를 제출한 후 새 회차를 시작할 수 있습니다.');
  const submissionState = work.submissionState?.submissions?.[key]
    ? work.submissionState
    : (data.studentPracticeSnapshots?.[key]?.work?.submissionState ?? work.submissionState);
  if (submissionState?.edits?.[key] || submissionState?.revisions?.[key])
    throw new Error('수정 중인 결과물을 제출하거나 수정을 취소한 후 새 회차를 시작해 주세요.');
  if (!now || !resetId) throw new Error('새 회차의 저장 정보를 확인해 주세요.');
  const review = getSavedPracticeFeedback(data, student.id, missionId, submission.submittedAt);
  const source = submission.savedDashboard?.runs?.[0]?.sourceSnapshot;
  const selectedDatasetId = submission.artifacts?.dataset?.id ?? source?.datasetId;
  const roundWork = sliceStudentMissionWork(work, student.id, missionId);
  if (!roundWork.submissionState.submissions[key]) {
    const saved = data.studentPracticeSnapshots?.[key]?.work;
    if (saved) Object.assign(roundWork, sliceStudentMissionWork(saved, student.id, missionId));
  }
  const archive = structuredClone({
    number: round.currentNumber,
    startedAt: round.startedAt,
    submittedAt: submission.submittedAt,
    mission: {
      ...mission,
      title: submission.artifacts?.mission?.title ?? mission.title,
      professor:
        submission.artifacts?.professorName ??
        mission.professor ??
        data.users.find(user => user.role === 'professor' && user.username === mission.ownerAccount)
          ?.name ??
        mission.ownerAccount,
    },
    submission,
    review,
    work: roundWork,
    datasets: getMissionDatasets(missionId, data.datasets ?? [], mission).map(dataset => ({
      ...dataset,
      currentVersionId:
        dataset.id === selectedDatasetId
          ? (submission.artifacts?.dataset?.versionId ??
            source?.versionId ??
            dataset.currentVersionId)
          : dataset.currentVersionId,
    })),
  });
  const withoutCurrent = values =>
    Object.fromEntries(Object.entries(values ?? {}).filter(([id]) => id !== key));
  return {
    ...data,
    studentPracticeRounds: {
      ...data.studentPracticeRounds,
      [key]: {
        currentNumber: round.currentNumber + 1,
        startedAt: now,
        history: [archive, ...round.history],
      },
    },
    practiceReviews: withoutCurrent(data.practiceReviews),
    practiceReviewDrafts: {
      ...withoutCurrent(data.practiceReviewDrafts),
      ...(data.practiceReviewDrafts?.[key]
        ? {
            [JSON.stringify([student.id, missionId, round.currentNumber])]: structuredClone(
              data.practiceReviewDrafts[key]
            ),
          }
        : {}),
    },
    practiceWorkResets: { ...data.practiceWorkResets, [key]: resetId },
    studentPracticeSnapshots: {
      ...data.studentPracticeSnapshots,
      [key]: {
        studentId: student.id,
        missionId,
        step: 'dataset',
        savedAt: now,
        progress: { status: 'notStarted', completedSteps: 0, hasSubmission: false },
        work: sliceStudentMissionWork({}, student.id, missionId),
      },
    },
  };
}
