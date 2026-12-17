import { managementMissions } from '../pages/professor/missions/missionManagementData.js';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData.js';

// Local student management and feedback remain separate from API mission management.
export function createProfessorWorkspaceMocks(data, professor, template) {
  if (data.professorMockWorkspaces?.[professor.id]) return data;
  const existingMissions = data.professorMissions ?? managementMissions;
  const hasWorkspace =
    data.professorStudents?.[professor.id]?.length &&
    existingMissions.some(mission => mission.ownerAccount === professor.username);
  const marker = { ...data.professorMockWorkspaces, [professor.id]: true };
  if (hasWorkspace) return { ...data, professorMockWorkspaces: marker };

  const sourceProfessor = template.users.find(user => user.username === 'professor01');
  const sourceMissions = (template.professorMissions ?? managementMissions).filter(
    mission => mission.ownerAccount === sourceProfessor.username
  );
  const sourceStudentIds = template.professorStudents?.[sourceProfessor.id] ?? [];
  const missingStudents = template.users.filter(
    user =>
      sourceStudentIds.includes(user.id) &&
      !data.users.some(existing => existing.id === user.id || existing.username === user.username)
  );
  const users = [...data.users, ...missingStudents];
  const students = sourceStudentIds.filter(id =>
    users.some(user => user.role === 'student' && user.id === id)
  );
  const missionIds = new Map(
    sourceMissions.map(mission => [mission.id, `professor-preview:${professor.id}:${mission.id}`])
  );
  const replacements = new Map([
    ...missionIds,
    [sourceProfessor.id, professor.id],
    [sourceProfessor.username, professor.username],
    [sourceProfessor.name, professor.name],
  ]);
  const pattern = new RegExp(
    [...replacements.keys()]
      .sort((a, b) => b.length - a.length)
      .map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|'),
    'g'
  );
  function remap(value) {
    if (typeof value === 'string') return value.replace(pattern, match => replacements.get(match));
    if (Array.isArray(value)) return value.map(remap);
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [remap(key), remap(item)])
      );
    return value;
  }
  function scopedRecords(records = {}, project = value => value) {
    return Object.fromEntries(
      Object.entries(records).flatMap(([key, value]) => {
        const [studentId, missionId] = JSON.parse(key);
        return students.includes(studentId) && missionIds.has(missionId)
          ? [[remap(key), remap(project(value, key))]]
          : [];
      })
    );
  }
  const missions = sourceMissions.map(mission => ({
    ...remap(mission),
    professor: professor.name,
    datasetIds: getMissionDatasets(mission.id, data.datasets, mission).map(dataset => dataset.id),
  }));
  const assignments = (template.professorMissionAssignments ?? [])
    .filter(
      item =>
        item.professorId === sourceProfessor.id &&
        students.includes(item.studentId) &&
        missionIds.has(item.missionId)
    )
    .map(remap);
  return {
    ...data,
    users,
    professorMockWorkspaces: marker,
    professorStudents: { ...data.professorStudents, [professor.id]: students },
    professorMissions: [...existingMissions, ...missions],
    professorMissionAssignments: [...(data.professorMissionAssignments ?? []), ...assignments],
    studentPracticeSnapshots: {
      ...scopedRecords(template.studentPracticeSnapshots, (snapshot, key) => ({
        ...snapshot,
        // Feedback reads the frozen submission. Student editing state duplicates
        // those artifacts and must not be copied for every professor account.
        work: {
          submissionState: {
            submissions: {
              [key]: snapshot.work?.submissionState?.submissions?.[key] ?? [],
            },
          },
        },
      })),
      ...data.studentPracticeSnapshots,
    },
    studentPracticeRounds: {
      ...scopedRecords(template.studentPracticeRounds),
      ...data.studentPracticeRounds,
    },
    practiceReviews: { ...scopedRecords(template.practiceReviews), ...data.practiceReviews },
  };
}
