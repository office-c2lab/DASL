import { managementMissions } from '../../../professor/missions/missionManagementData.js';
import { getMissionDatasets } from '../dataset/studentMissionDatasetData.js';

// Resolve cached API IDs for local checkpoints; retained examples support older saved work.
export function getStudentPracticeMission(data, missionId, studentId) {
  return (
    data.studentApiCatalog?.[studentId]?.missions?.[missionId] ??
    data.professorMissions?.find(mission => mission.id === missionId) ??
    managementMissions.find(mission => mission.id === missionId) ??
    null
  );
}

export function getStudentPracticeDatasets(data, studentId, mission) {
  if (mission?.source === 'api') {
    const catalog = data.studentApiCatalog?.[studentId]?.datasets ?? {};
    return (mission.datasetIds ?? []).map(id => catalog[id]).filter(Boolean);
  }
  return getMissionDatasets(mission.id, data.datasets, mission);
}
