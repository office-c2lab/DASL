export const professorPracticeListPath = '/professor/students/progress';
export const professorPracticeResultsPath = professorPracticeListPath;
export const getProfessorSubmissionStudentsPath = missionId =>
  `${professorPracticeResultsPath}/missions/${encodeURIComponent(missionId)}`;
export const getPracticeListLabel = role => (role === 'admin' ? '실습 현황' : '결과 및 피드백');
export const getPracticeListPath = role =>
  role === 'admin' ? '/admin/students/progress' : professorPracticeListPath;

export function getProfessorPracticePath(studentId, missionId, role = 'professor') {
  return `${getPracticeListPath(role)}/${encodeURIComponent(studentId)}/${encodeURIComponent(missionId)}`;
}
