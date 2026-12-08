// Dataset assignments for the current preview mission catalog.
// Entries resolve only to active registered datasets; missing records are never fabricated.
const missionDatasetIds = {
  'regional-living-linkage': ['population', 'traffic', 'facilities'],
  'public-facilities': ['facilities', 'population', 'districts'],
  'chuncheon-population': ['population', 'districts', 'households', 'facilities'],
  'traffic-safety': ['accidents', 'traffic', 'safety', 'districts', 'population'],
  'welfare-demand': ['population', 'welfare', 'districts'],
  'regional-consumption': ['consumption', 'population', 'districts'],
  'living-environment': ['waste', 'districts'],
};

export function getMissionDatasets(
  missionId,
  registeredDatasets,
  studentId,
  generatedDatasets = {}
) {
  const provided = (missionDatasetIds[missionId] ?? [])
    .map(id => registeredDatasets.find(dataset => dataset.id === id && dataset.active))
    .filter(Boolean);
  const generated = studentId
    ? Object.values(generatedDatasets[studentId] ?? {}).filter(
        dataset =>
          dataset.origin === 'student-linkage' &&
          dataset.ownerStudentId === studentId &&
          dataset.missionId === missionId &&
          dataset.active
      )
    : [];
  return [...provided, ...generated];
}
