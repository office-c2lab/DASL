import { canManageUser, getActiveProfessor } from '../../../admin/users/userAccess.js';
import { managementMissions } from '../../missions/missionManagementData.js';

export function getMissionAssignmentContext(data, actor, missionId) {
  const professor = getActiveProfessor(data, actor);
  const mission = (data.professorMissions ?? managementMissions).find(
    item => item.id === missionId && item.ownerAccount === actor.account
  );
  if (!professor || !mission) return null;
  const students = data.users.filter(user => canManageUser(data, actor, user));
  const eligibleIds = new Set(students.map(user => user.id));
  const assignedIds = [
    ...new Set(
      (data.professorMissionAssignments ?? [])
        .filter(
          item =>
            item.professorId === professor.id &&
            item.missionId === missionId &&
            eligibleIds.has(item.studentId)
        )
        .map(item => item.studentId)
    ),
  ];
  return { professor, mission, students, assignedIds };
}

export function saveMissionAssignments(
  data,
  actor,
  missionId,
  studentIds,
  { expectedStudentIds, assignedAt } = {}
) {
  const context = getMissionAssignmentContext(data, actor, missionId);
  if (!context) throw new Error('미션을 찾을 수 없거나 배정 권한이 없습니다.');
  const ids = [...new Set(studentIds)];
  const eligibleIds = new Set(context.students.map(user => user.id));
  if (ids.some(id => !eligibleIds.has(id)))
    throw new Error('담당 학생 또는 직접 등록한 학생만 배정할 수 있습니다.');
  if (
    expectedStudentIds &&
    JSON.stringify([...expectedStudentIds].sort()) !==
      JSON.stringify([...context.assignedIds].sort())
  )
    throw new Error('배정 정보가 변경되었습니다. 새로고침 후 다시 시도해 주세요.');
  const assignments = data.professorMissionAssignments ?? [];
  const isCurrent = item =>
    item.professorId === context.professor.id && item.missionId === missionId;
  return {
    ...data,
    professorMissionAssignments: [
      ...assignments.filter(item => !isCurrent(item) || !eligibleIds.has(item.studentId)),
      ...ids.map(
        studentId =>
          assignments.find(item => isCurrent(item) && item.studentId === studentId) ?? {
            id: `assignment:${context.professor.id}:${studentId}:${missionId}`,
            professorId: context.professor.id,
            studentId,
            missionId,
            assignedAt,
          }
      ),
    ],
  };
}
