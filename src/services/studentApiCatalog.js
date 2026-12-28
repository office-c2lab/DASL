import { getMockDomain, mutateMockDomain } from './mockDataRepository';
import { missionSteps } from '../pages/student/missions/shared/missionUiConfig';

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
    for (const dataset of datasets) {
      const previous = current.datasets[dataset.id];
      next.datasets[dataset.id] =
        dataset.remote && previous?.currentVersionId
          ? { ...dataset, versions: previous.versions, currentVersionId: previous.currentVersionId }
          : dataset;
    }
  }
  if (JSON.stringify(current) === JSON.stringify(next)) return next;
  mutateMockDomain(data => ({
    ...data,
    studentApiCatalog: { ...data.studentApiCatalog, [studentId]: next },
  }));
  return next;
}

export function cacheStudentApiDatasetSource(studentId, datasetId, version) {
  mutateMockDomain(data => {
    const catalog = data.studentApiCatalog?.[studentId];
    const dataset = catalog?.datasets[datasetId];
    if (!dataset) return data;
    return {
      ...data,
      studentApiCatalog: {
        ...data.studentApiCatalog,
        [studentId]: {
          ...catalog,
          datasets: {
            ...catalog.datasets,
            [datasetId]: { ...dataset, versions: [version], currentVersionId: version.id },
          },
        },
      },
    };
  });
}
