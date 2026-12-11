import { canViewDataset } from '../../admin/datasets/datasetAccess.js';
import { studentMissions } from '../../student/missions/shared/studentMissionData.js';
import { getMissionOverview } from '../../student/missions/overview/studentMissionOverviewData.js';
import { getMissionDatasets } from '../../student/missions/dataset/studentMissionDatasetData.js';
import { getMissionLinkageReferences } from '../../student/missions/linkage/missionLinkageReferences.js';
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
  const references = [
    ...getMissionLinkageReferences(mission.id),
    ...(mission.providedLinkageReferences ?? []),
  ];
  const assigned = Array.isArray(mission.datasetIds)
    ? [
        ...mission.datasetIds.map(id => ({ id, purpose: 'practice' })),
        ...(mission.linkageDatasetIds ?? []).map(id => ({ id, purpose: 'linkage' })),
      ].map(item => {
        const reference =
          item.purpose === 'linkage' && references.find(dataset => dataset.id === item.id);
        return {
          ...item,
          dataset: reference || datasets.find(dataset => dataset.id === item.id),
          ...(reference ? { reference: true } : {}),
        };
      })
    : getMissionDatasets(mission.id, datasets).map(dataset => ({
        id: dataset.id,
        dataset,
        purpose: 'practice',
      }));
  const resolved = assigned.map(({ id, dataset, purpose, reference }) => {
    if (!reference && !canViewDataset(dataset, actor)) return { id, purpose, unavailable: true };
    const versionId = mission.datasetVersions?.[id] ?? dataset.currentVersionId;
    return {
      id,
      purpose,
      dataset,
      version: dataset.versions.find(version => version.id === versionId),
      ...(reference ? { reference: true } : {}),
    };
  });
  return {
    mission,
    description: mission.description ?? example?.description ?? '',
    overview,
    datasets: [
      ...resolved,
      ...(!Array.isArray(mission.datasetIds)
        ? getMissionLinkageReferences(mission.id).map(dataset => ({
            id: dataset.id,
            dataset,
            version: dataset.versions[0],
            reference: true,
            purpose: 'linkage',
          }))
        : []),
    ],
  };
}
