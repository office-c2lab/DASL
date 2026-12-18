import { legacyMissionDatasetIds } from '../../../../mocks/legacyMissionDatasetIds.js';

export function getMissionDatasets(missionId, registeredDatasets, mission) {
  return (mission?.datasetIds ?? legacyMissionDatasetIds[missionId] ?? [])
    .map(id => registeredDatasets.find(dataset => dataset.id === id && dataset.active))
    .filter(Boolean);
}

export function getSelectedMissionDataset(datasets, studentId, missionId, state) {
  const selection = state.datasetSelections?.[studentId]?.[missionId];
  const id = Array.isArray(selection) ? selection[0] : selection;
  return datasets.find(dataset => dataset.active && dataset.id === id);
}
