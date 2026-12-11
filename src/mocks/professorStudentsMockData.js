export const professorStudentsSeed = 'professor-students-v1';
export const professorPracticeSeed = 'professor-practice-v1';
const practiceExamples = [
  { status: 'inProgress', completedSteps: 4 },
  { status: 'submitted', completedSteps: 7 },
  { status: 'inProgress', completedSteps: 2 },
  { status: 'notStarted', completedSteps: 0 },
  { status: 'reviewed', completedSteps: 7 },
  { status: 'inProgress', completedSteps: 3 },
  { status: 'submitted', completedSteps: 7 },
  { status: 'notStarted', completedSteps: 0 },
];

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
    professorMissionAssignments: ids
      .flatMap((studentId, index) =>
        availableMissions.slice(0, counts[index]).map(mission => ({
          id: `assignment:${professor.id}:${studentId}:${mission.id}`,
          professorId: professor.id,
          studentId,
          missionId: mission.id,
          assignedAt: '2026-12-01T00:00:00Z',
        }))
      )
      .map((assignment, index) => ({
        ...assignment,
        practiceProgress: practiceExamples[index % practiceExamples.length],
      })),
  };
}

export function mergeProfessorPracticeMocks(envelope, missions) {
  if (envelope.seededCatalogs?.includes(professorPracticeSeed)) return envelope;
  const defaults = createProfessorStudentMocks(
    envelope.data.users,
    envelope.data.professorMissions ?? missions
  );
  const examples = new Map(
    defaults.professorMissionAssignments.map(item => [item.id, item.practiceProgress])
  );
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), professorPracticeSeed],
    data: {
      ...envelope.data,
      professorMissionAssignments: (envelope.data.professorMissionAssignments ?? []).map(item =>
        !item.practiceProgress && examples.has(item.id)
          ? { ...item, practiceProgress: examples.get(item.id) }
          : item
      ),
    },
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
