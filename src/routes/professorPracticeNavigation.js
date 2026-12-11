export const professorPracticeListPath = '/professor/students/progress';
export const getPracticeListPath = role =>
  role === 'admin' ? '/admin/students/progress' : professorPracticeListPath;

export function getProfessorPracticePath(studentId, missionId, role = 'professor') {
  return `${getPracticeListPath(role)}/${encodeURIComponent(studentId)}/${encodeURIComponent(missionId)}`;
}
