import { canViewDataset } from '../../admin/datasets/datasetAccess.js';
import { studentMissions } from '../../student/missions/shared/studentMissionData.js';
import { getMissionOverview } from '../../student/missions/overview/studentMissionOverviewData.js';
import { getMissionDatasets } from '../../student/missions/dataset/studentMissionDatasetData.js';
import { getOwnedManagementMissions } from './missionManagementData.js';
import { missionDeliverables } from '../../student/missions/shared/missionDeliverables.js';

export function getProfessorMissionDetail(missions, missionId, datasets, actor) {
  const mission = getOwnedManagementMissions(missions, actor).find(item => item.id === missionId);
  if (!mission) return null;
  const example = studentMissions.find(item => item.id === mission.id);
  const overview = {
    ...(mission.overview ?? (example ? getMissionOverview(example) : {})),
    deliverables: missionDeliverables,
  };
  const assigned = (
    Array.isArray(mission.datasetIds)
      ? mission.datasetIds.map(id => ({ id, dataset: datasets.find(dataset => dataset.id === id) }))
      : getMissionDatasets(mission.id, datasets).map(dataset => ({ id: dataset.id, dataset }))
  ).map(item => ({ ...item, purpose: 'practice' }));
  const resolved = assigned.map(({ id, dataset, purpose }) => {
    if (!canViewDataset(dataset, actor)) return { id, purpose, unavailable: true };
    const versionId = mission.datasetVersions?.[id] ?? dataset.currentVersionId;
    return {
      id,
      purpose,
      dataset,
      version: dataset.versions.find(version => version.id === versionId),
    };
  });
  return {
    mission,
    description: mission.description ?? example?.description ?? '',
    overview,
    datasets: resolved,
  };
}
