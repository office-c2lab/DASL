import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { missionSteps } from '../pages/student/missions/shared/studentMissionData';

// Only metadata is cached here so unfinished local work can keep the API IDs.
// Preview rows are never registered as full practice data.
export function cacheStudentApiCatalog(studentId, { missions = [], missionId, datasets } = {}) {
  const current = getMockDomain().studentApiCatalog?.[studentId] ?? { missions: {}, datasets: {} };
  const next = { missions: { ...current.missions }, datasets: { ...current.datasets } };
  for (const mission of missions)
    next.missions[mission.id] = {
      status: 'notStarted',
      completedSteps: 0,
      totalSteps: missionSteps.length,
      ...next.missions[mission.id],
      ...mission,
    };
  if (datasets) {
    next.missions[missionId] = {
      ...next.missions[missionId],
      id: missionId,
      source: 'api',
      datasetIds: datasets.map(dataset => dataset.id),
    };
    for (const dataset of datasets) next.datasets[dataset.id] = dataset;
  }
  if (JSON.stringify(current) === JSON.stringify(next)) return;
  mutateMockDomain(data => ({
    ...data,
    studentApiCatalog: { ...data.studentApiCatalog, [studentId]: next },
  }));
}
