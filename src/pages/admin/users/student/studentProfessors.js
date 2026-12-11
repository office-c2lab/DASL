export function getStudentProfessors(data, studentId) {
  return data.users.filter(
    user => user.role === 'professor' && data.professorStudents?.[user.id]?.includes(studentId)
  );
}

export function setStudentProfessors(data, studentId, professorIds) {
  if (!Array.isArray(professorIds)) throw new Error('담당 교수를 확인해 주세요.');
  const ids = new Set(professorIds);
  if (
    !data.users.some(user => user.id === studentId && user.role === 'student') ||
    [...ids].some(id => !data.users.some(user => user.id === id && user.role === 'professor'))
  )
    throw new Error('학생 또는 담당 교수를 찾을 수 없습니다.');
  const professorStudents = { ...data.professorStudents };
  for (const professor of data.users.filter(user => user.role === 'professor')) {
    const current = professorStudents[professor.id] ?? [];
    professorStudents[professor.id] = ids.has(professor.id)
      ? [...new Set([...current, studentId])]
      : current.filter(id => id !== studentId);
  }
  return { ...data, professorStudents };
}
