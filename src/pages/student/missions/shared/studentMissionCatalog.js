import { managementMissions } from '../../../professor/missions/missionManagementData.js';
import { getMissionDatasets } from '../dataset/studentMissionDatasetData.js';
import { getLegacyPracticeOverview } from '../../../../mocks/legacyPracticeOverview.js';

// Resolve cached API IDs for local checkpoints; retained examples support older saved work.
export function getStudentPracticeMission(data, missionId, studentId) {
  const remote = data.studentApiCatalog?.[studentId]?.missions?.[missionId];
  if (remote) return remote;
  const legacy =
    data.professorMissions?.find(mission => mission.id === missionId) ??
    managementMissions.find(mission => mission.id === missionId) ??
    null;
  return legacy ? { ...legacy, overview: getLegacyPracticeOverview(legacy) } : null;
}

export function getStudentPracticeDatasets(data, studentId, mission) {
  if (mission?.source === 'api') {
    const catalog = data.studentApiCatalog?.[studentId]?.datasets ?? {};
    return (mission.datasetIds ?? []).map(id => catalog[id]).filter(Boolean);
  }
  return getMissionDatasets(mission.id, data.datasets, mission);
}
