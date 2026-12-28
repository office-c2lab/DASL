import { missionSteps, getMissionCompletedSteps } from './missionUiConfig.js';

export const studentSourcePendingMessage =
  '실습용 원본 데이터가 아직 준비되지 않았습니다. 미리보기는 확인할 수 있습니다.';

export function mapStudentMissionSummary(mission) {
  return {
    id: mission.id,
    source: 'api',
    title: mission.name,
    professor: mission.professor_name || '담당 교수자 미등록',
    datasetCount: mission.dataset_count,
    completedSteps: getMissionCompletedSteps(mission.completed_steps),
    totalSteps: missionSteps.length,
    status: mission.is_in_progress ? 'inProgress' : 'notStarted',
    hasSubmissionHistory: mission.has_completed,
    resumeDestination: 'overview',
  };
}

export function mapStudentMissionDetail(id, mission) {
  return {
    id,
    source: 'api',
    title: mission.name,
    professor: mission.professor_name || '담당 교수자 미등록',
    overview: {
      background: mission.description,
      goals: (mission.goals ?? []).map(goal => goal.name),
      instructions: (mission.goals ?? []).map(goal => ({
        title: goal.name,
        description: goal.description,
      })),
    },
  };
}

export function mapStudentMissionDataset(dataset) {
  return {
    id: dataset.id,
    name: dataset.name,
    description: dataset.description || '',
    remote: true,
    source: '',
    active: true,
    versions: [],
    currentVersionId: null,
  };
}
