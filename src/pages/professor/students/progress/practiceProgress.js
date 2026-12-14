import { getActiveProfessor } from '../../../admin/users/userAccess.js';
import { managementMissions } from '../../missions/missionManagementData.js';
import { missionSteps } from '../../../student/missions/shared/studentMissionData.js';
import { getSavedPracticeFeedback } from './practiceFeedback.js';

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
    ...(isAdmin
      ? Object.values(data.studentPracticeSnapshots ?? {}).map(snapshot => ({
          studentId: snapshot.studentId,
          missionId: snapshot.missionId,
        }))
      : []),
  ];
  return assignments.flatMap(assignment => {
    const mission = missions.get(assignment.missionId);
    const student = students.get(assignment.studentId);
    const key = JSON.stringify([assignment.studentId, assignment.missionId]);
    if (
      (!isAdmin && assignment.professorId !== professor.id) ||
      !mission ||
      !student ||
      seen.has(key)
    )
      return [];
    seen.add(key);
    const checkpoint = data.studentPracticeSnapshots?.[key];
    const live = checkpoint?.progress ?? getLiveProgress(mission, student);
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
      : Math.max(0, Math.min(missionSteps.length, Number(progress.completedSteps) || 0));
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
      (status === 'all' || row.status === status) &&
      (!missionId || row.mission.id === missionId) &&
      (!keyword ||
        [row.student.name, row.student.username].some(value =>
          String(value ?? '')
            .toLocaleLowerCase('ko-KR')
            .includes(keyword)
        ))
  );
}
