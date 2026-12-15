export const professorPracticeListPath = '/professor/students/progress';
export const professorPracticeResultsPath = `${professorPracticeListPath}?tab=results`;
export const getPracticeListLabel = role => (role === 'admin' ? '실습 현황' : '실습 현황 및 결과');
export const getPracticeListPath = role =>
  role === 'admin' ? '/admin/students/progress' : professorPracticeListPath;

export function getProfessorPracticePath(studentId, missionId, role = 'professor') {
  return `${getPracticeListPath(role)}/${encodeURIComponent(studentId)}/${encodeURIComponent(missionId)}`;
}
