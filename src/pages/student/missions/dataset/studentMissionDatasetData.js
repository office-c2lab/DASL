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

export function getMissionDatasets(missionId, registeredDatasets) {
  return (missionDatasetIds[missionId] ?? [])
    .map(id =>
      registeredDatasets.find(
        dataset =>
          dataset.id === id &&
          dataset.active &&
          (!dataset.purpose || dataset.purpose === 'practice')
      )
    )
    .filter(Boolean);
}

export function getSelectedMissionDataset(datasets, studentId, missionId, state) {
  const selection = state.datasetSelections?.[studentId]?.[missionId];
  const id = Array.isArray(selection) ? selection[0] : selection;
  return datasets.find(dataset => dataset.active && dataset.id === id);
}
