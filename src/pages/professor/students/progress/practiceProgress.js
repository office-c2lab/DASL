import { getActiveProfessor } from '../../../admin/users/userAccess.js';
import { managementMissions } from '../../missions/missionManagementData.js';
import {
  missionSteps,
  getMissionCompletedSteps,
} from '../../../student/missions/shared/missionUiConfig.js';
import { getSavedPracticeFeedback } from './practiceFeedback.js';
import { studentMissionNavigation } from '../../../../routes/studentMissionNavigation.js';

export const getPracticeDisplayStatus = status => (status === 'reviewed' ? 'submitted' : status);

export function getPracticeSummary(rows) {
  return rows.reduce(
    (summary, row) => {
      summary.total += 1;
      const status = getPracticeDisplayStatus(row.status);
      if (Object.hasOwn(summary, status)) summary[status] += 1;
      return summary;
    },
    { total: 0, notStarted: 0, inProgress: 0, submitted: 0 }
  );
}

export function getPracticeStageLabel(row) {
  if (['submitted', 'reviewed'].includes(row.status)) return '실습 완료';
  if (row.status === 'notStarted') return '—';
  const destination = studentMissionNavigation[row.currentStep];
  return destination && !['overview', 'list', 'result', 'rounds'].includes(row.currentStep)
    ? destination.label
    : missionSteps[Math.min(Math.max(0, Number(row.completedSteps) || 0), missionSteps.length - 1)];
}

export function formatLastPracticeAt(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return '—';
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${fields.month}.${fields.day} ${fields.hour}:${fields.minute}`;
}

export function getProfessorPracticeRows(data, actor, getLiveProgress = () => null) {
  const professor = getActiveProfessor(data, actor);
  const isAdmin =
    actor.role === 'admin' &&
    data.users.some(
      user => user.role === 'admin' && user.username === actor.account && user.status === 'active'
    );
  if (!professor && !isAdmin) return [];
  const missions = new Map(
    (data.professorMissions ?? managementMissions)
      .filter(mission => isAdmin || mission.ownerAccount === actor.account)
      .map(mission => [mission.id, mission])
  );
  const students = new Map(
    data.users.filter(user => user.role === 'student').map(user => [user.id, user])
  );
  const seen = new Set();
  const assignments = [
    ...(data.professorMissionAssignments ?? []),
    ...Object.values(data.studentPracticeSnapshots ?? {}).map(snapshot => ({
      studentId: snapshot.studentId,
      missionId: snapshot.missionId,
    })),
    ...(data.auxiliary?.results ?? []).map(result => ({
      studentId: result.studentId,
      missionId: result.missionId,
    })),
  ];
  return assignments.flatMap(assignment => {
    const mission = missions.get(assignment.missionId);
    const student = students.get(assignment.studentId);
    const key = JSON.stringify([assignment.studentId, assignment.missionId]);
    if (
      (!isAdmin && assignment.professorId && assignment.professorId !== professor.id) ||
      !mission ||
      !student ||
      seen.has(key)
    )
      return [];
    seen.add(key);
    const checkpoint = data.studentPracticeSnapshots?.[key];
    const localProgress = getLiveProgress(mission, student);
    const newerSubmission =
      localProgress?.hasSubmission &&
      Date.parse(localProgress.submittedAt) > (Date.parse(checkpoint?.progress?.submittedAt) || 0);
    const live = newerSubmission ? localProgress : (checkpoint?.progress ?? localProgress);
    const result = (checkpoint ? [] : (data.auxiliary?.results ?? []))
      .filter(item => item.studentId === student.id && item.missionId === mission.id)
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))[0];
    const currentResult =
      result &&
      (!live?.hasSubmission || String(result.submittedAt ?? '') >= String(live.submittedAt ?? ''))
        ? result
        : null;
    const feedback =
      currentResult &&
      (data.auxiliary?.feedback ?? []).find(
        item =>
          item.resultId === currentResult.id &&
          item.professorAccount === (isAdmin ? mission.ownerAccount : actor.account)
      );
    const progress =
      live && (checkpoint || live.status !== 'notStarted')
        ? live
        : (assignment.practiceProgress ?? { status: 'notStarted', completedSteps: 0 });
    const submittedAt = live?.submittedAt ?? currentResult?.submittedAt;
    const savedReview = getSavedPracticeFeedback(data, student.id, mission.id, submittedAt);
    const status =
      savedReview || feedback
        ? 'reviewed'
        : currentResult && progress.status !== 'reviewed'
          ? 'submitted'
          : progress.status;
    const completedSteps = ['submitted', 'reviewed'].includes(status)
      ? missionSteps.length
      : getMissionCompletedSteps(
          progress.completedSteps,
          progress === live ? missionSteps.length : progress.totalSteps
        );
    return [
      {
        id: key,
        student,
        mission,
        status,
        completedSteps,
        totalSteps: missionSteps.length,
        percent: Math.round((completedSteps / missionSteps.length) * 100),
        submittedAt,
        currentStep: newerSubmission
          ? progress.resumeDestination
          : (checkpoint?.step ?? progress.resumeDestination),
        lastPracticedAt:
          status === 'notStarted'
            ? null
            : ((newerSubmission ? localProgress.submittedAt : checkpoint?.savedAt) ??
              progress.lastPracticedAt ??
              progress.updatedAt ??
              submittedAt ??
              null),
        feedback: savedReview?.content ?? feedback?.content,
        reviewedAt: savedReview?.reviewedAt ?? feedback?.reviewedAt,
      },
    ];
  });
}

export function savePracticeFeedback(
  data,
  actor,
  studentId,
  missionId,
  content,
  { submittedAt, reviewedAt, getLiveProgress } = {}
) {
  if (actor.role !== 'professor') throw new Error('담당 교수자만 검토 의견을 작성할 수 있습니다.');
  const practiceKey = JSON.stringify([studentId, missionId]);
  const roundState = data.studentPracticeRounds?.[practiceKey];
  const archived = roundState?.history.find(item => item.submittedAt === submittedAt);
  if (archived) {
    const professor = getActiveProfessor(data, actor);
    const mission = (data.professorMissions ?? managementMissions).find(
      item => item.id === missionId
    );
    if (!professor || mission?.ownerAccount !== actor.account)
      throw new Error('실습을 찾을 수 없거나 검토 권한이 없습니다.');
    if (!content.trim()) throw new Error('검토 의견을 입력해 주세요.');
    return {
      ...data,
      studentPracticeRounds: {
        ...data.studentPracticeRounds,
        [practiceKey]: {
          ...roundState,
          history: roundState.history.map(item =>
            item.number === archived.number
              ? {
                  ...item,
                  review: {
                    content: content.trim(),
                    professorAccount: actor.account,
                    submittedAt,
                    reviewedAt,
                  },
                }
              : item
          ),
        },
      },
      practiceReviewDrafts: {
        ...data.practiceReviewDrafts,
        [JSON.stringify([studentId, missionId, archived.number])]: undefined,
      },
    };
  }
  const row = getProfessorPracticeRows(data, actor, getLiveProgress).find(
    item => item.student.id === studentId && item.mission.id === missionId
  );
  if (!row) throw new Error('실습을 찾을 수 없거나 검토 권한이 없습니다.');
  if (!['submitted', 'reviewed'].includes(row.status) || !row.submittedAt)
    throw new Error('학생이 실습 결과를 제출한 후 검토 의견을 등록할 수 있습니다.');
  if (row.submittedAt !== submittedAt)
    throw new Error('제출 결과가 변경되었습니다. 최신 결과를 확인한 후 다시 작성해 주세요.');
  if (!content.trim()) throw new Error('검토 의견을 입력해 주세요.');
  const key = JSON.stringify([studentId, missionId]);
  return {
    ...data,
    practiceReviews: {
      ...data.practiceReviews,
      [key]: { content: content.trim(), professorAccount: actor.account, submittedAt, reviewedAt },
    },
    practiceReviewDrafts: {
      ...data.practiceReviewDrafts,
      [key]: undefined,
    },
  };
}

export function filterProfessorPracticeRows(
  rows,
  { status = 'all', missionId = '', query = '' } = {}
) {
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return rows.filter(
    row =>
      (status === 'all' ||
        row.status === status ||
        (status === 'submitted' && row.status === 'reviewed')) &&
      (!missionId || row.mission.id === missionId) &&
      (!keyword ||
        [row.student.name, row.student.username].some(value =>
          String(value ?? '')
            .toLocaleLowerCase('ko-KR')
            .includes(keyword)
        ))
  );
}
