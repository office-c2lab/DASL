import { v4 as uuidv4 } from 'uuid';
import { getMissionOverview } from '../../student/missions/overview/studentMissionOverviewData.js';
import { getMissionRegistrationDatasets } from './missionRegistration.js';

export function createMissionDraft(detail) {
  const mission = detail?.mission;
  const overview = detail?.overview ?? getMissionOverview({ id: '', description: '' });
  const row = values => ({ ...values, id: uuidv4() });
  return {
    title: mission?.title ?? '',
    category: mission?.category ?? '',
    description: detail?.description ?? '',
    background: mission ? (overview.background ?? '') : '',
    institution: mission ? (overview.institution ?? '') : '',
    department: mission ? (overview.department ?? '') : '',
    role: mission ? (overview.role ?? '') : '',
    visibility: mission?.visibility === 'public' ? 'public' : 'private',
    datasetIds: [...(mission?.datasetIds ?? detail?.datasets.map(item => item.id) ?? [])],
    goals:
      overview.goals?.length && mission
        ? overview.goals.map(value => row({ value }))
        : [row({ value: '' })],
    instructions:
      mission && overview.instructions?.length
        ? overview.instructions.map(item => row(structuredClone(item)))
        : [row({ title: '', description: '' })],
  };
}

export function getMissionFormDatasets(datasets, actor, detail) {
  const available = getMissionRegistrationDatasets(datasets, actor);
  const ids = new Set(available.map(dataset => dataset.id));
  return [
    ...available,
    ...(detail?.datasets ?? [])
      .filter(item => item.dataset && !ids.has(item.id))
      .map(item => item.dataset),
  ];
}

export function createMissionCopyDraft(detail) {
  return {
    ...createMissionDraft(detail),
    title: `${detail.mission.title} (복사본)`,
    visibility: 'private',
  };
}
