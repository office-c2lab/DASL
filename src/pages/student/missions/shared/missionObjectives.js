// A goal and its explanation are one visible item. Keep unmatched legacy rows visible.
export function getMissionObjectives(overview) {
  const goals = overview?.goals ?? [];
  const instructions = overview?.instructions ?? [];
  return Array.from({ length: Math.max(goals.length, instructions.length) }, (_, index) => ({
    title: goals[index] ?? instructions[index]?.title ?? '',
    description: instructions[index]?.description ?? '',
    ...(instructions[index]?.analysisScope
      ? { analysisScope: instructions[index].analysisScope }
      : {}),
  }));
}

export function resolveStudentMissionContent(example, registered) {
  if (!registered) return example;
  const fields = ['title', 'description', 'category', 'professor', 'overview', 'datasetIds'];
  return {
    ...example,
    ...Object.fromEntries(
      fields
        .filter(field => registered[field] !== undefined)
        .map(field => [field, registered[field]])
    ),
  };
}
