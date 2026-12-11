export const professorStudentsSeed = 'professor-students-v1';

export function createProfessorStudentMocks(users, missions) {
  const professor = users.find(user => user.id === 'user-professor01' && user.role === 'professor');
  if (!professor) return { professorStudents: {}, professorMissionAssignments: [] };
  const ids = [1, 2, 3, 4, 5, 9, 7]
    .map(index => `user-student${String(index).padStart(2, '0')}`)
    .filter(id => users.some(user => user.id === id && user.role === 'student'));
  const availableMissions = missions.filter(
    mission => mission.ownerAccount === professor.username && mission.visibility === 'public'
  );
  const counts = [3, 2, 1, 0, 2, 0, 0];
  return {
    professorStudents: { [professor.id]: ids },
    professorMissionAssignments: ids.flatMap((studentId, index) =>
      availableMissions.slice(0, counts[index]).map(mission => ({
        id: `assignment:${professor.id}:${studentId}:${mission.id}`,
        professorId: professor.id,
        studentId,
        missionId: mission.id,
        assignedAt: '2026-12-01T00:00:00Z',
      }))
    ),
  };
}

export function mergeProfessorStudentMocks(envelope, missions) {
  if (envelope.seededCatalogs?.includes(professorStudentsSeed)) return envelope;
  const users = envelope.data.users;
  const defaults = createProfessorStudentMocks(users, envelope.data.professorMissions ?? missions);
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), professorStudentsSeed],
    data: {
      ...envelope.data,
      users,
      professorStudents: envelope.data.professorStudents ?? defaults.professorStudents,
      professorMissionAssignments:
        envelope.data.professorMissionAssignments ?? defaults.professorMissionAssignments,
    },
  };
}
