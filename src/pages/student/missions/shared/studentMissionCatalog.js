import { managementMissions } from '../../../professor/missions/missionManagementData.js';

// Student practice still uses the preview catalog independently of API mission management.
export function getStudentPracticeMission(data, missionId) {
  return (
    data.professorMissions?.find(mission => mission.id === missionId) ??
    managementMissions.find(mission => mission.id === missionId) ??
    null
  );
}
