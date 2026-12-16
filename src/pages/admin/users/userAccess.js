export function getActiveProfessor(data, actor) {
  if (actor.role !== 'professor' || !actor.account) return null;
  return (
    data.users.find(
      user =>
        user.role === 'professor' && user.username === actor.account && user.status === 'active'
    ) ?? null
  );
}

export function canManageUser(data, actor, user, { creating = false } = {}) {
  if (actor.role === 'admin') return true;
  const professor = getActiveProfessor(data, actor);
  return Boolean(
    professor &&
    user?.role === 'student' &&
    (creating ||
      user.createdByUserId === professor.id ||
      data.professorStudents?.[professor.id]?.includes(user.id))
  );
}

export function canDeleteUser(data, actor, user) {
  return Boolean(
    user && user.role !== 'admin' && actor.role === 'admin' && canManageUser(data, actor, user)
  );
}
