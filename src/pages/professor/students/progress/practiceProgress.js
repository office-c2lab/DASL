import { getActiveProfessor } from '../../../admin/users/userAccess.js';
import { managementMissions } from '../../missions/missionManagementData.js';
import { missionSteps } from '../../../student/missions/shared/studentMissionData.js';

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
    const status = feedback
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
        submittedAt: live?.submittedAt ?? currentResult?.submittedAt,
        feedback: checkpoint?.review?.content ?? feedback?.content,
      },
    ];
  });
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
