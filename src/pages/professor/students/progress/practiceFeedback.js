export function getSavedPracticeFeedback(data, studentId, missionId, submittedAt) {
  const key = JSON.stringify([studentId, missionId]);
  const archived = data.studentPracticeRounds?.[key]?.history?.find(
    item => item.submittedAt === submittedAt
  );
  if (archived) return archived.review ?? null;
  const saved = data.practiceReviews?.[key];
  if (saved) return saved.submittedAt === submittedAt ? saved : null;
  const checkpoint = data.studentPracticeSnapshots?.[key];
  if (checkpoint) {
    return checkpoint.progress?.submittedAt === submittedAt ? (checkpoint.review ?? null) : null;
  }
  const result = (data.auxiliary?.results ?? []).find(
    item =>
      item.studentId === studentId &&
      item.missionId === missionId &&
      item.submittedAt === submittedAt
  );
  const mission = data.professorMissions?.find(item => item.id === missionId);
  return result
    ? (data.auxiliary?.feedback ?? []).find(
        item => item.resultId === result.id && item.professorAccount === mission?.ownerAccount
      )
    : null;
}
