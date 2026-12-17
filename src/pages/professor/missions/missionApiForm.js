import { v4 as uuidv4 } from 'uuid';

export function createApiMissionDraft(detail) {
  return {
    title: detail?.mission.title ?? '',
    background: detail?.overview.background ?? '',
    visibility: detail?.mission.visibility ?? 'private',
    datasetIds: [...(detail?.mission.datasetIds ?? [])],
    objectives: detail?.overview.instructions.length
      ? detail.overview.instructions.map(goal => ({ ...goal, id: uuidv4() }))
      : [{ id: uuidv4(), title: '', description: '' }],
  };
}

export function validateApiMissionDraft(draft, availableDatasets) {
  const errors = [];
  if (!draft.title.trim()) errors.push('미션명을 입력해 주세요.');
  if (!draft.background.trim()) errors.push('실습 배경 및 역할을 입력해 주세요.');
  if (
    !draft.objectives.length ||
    draft.objectives.some(goal => !goal.title.trim() || !goal.description.trim())
  )
    errors.push('실습 수행 목표의 제목과 설명을 입력해 주세요.');
  if (!draft.datasetIds.length) errors.push('데이터셋을 한 개 이상 선택해 주세요.');
  if (draft.datasetIds.some(id => !availableDatasets.some(dataset => dataset.id === id)))
    errors.push('선택한 데이터셋의 접근 가능 여부를 다시 확인해 주세요.');
  return errors;
}

export function missionRequestValues(draft) {
  return {
    name: draft.title.trim(),
    description: draft.background.trim(),
    is_active: draft.visibility === 'public',
    goals: draft.objectives.map(goal => ({
      name: goal.title.trim(),
      description: goal.description.trim(),
    })),
    dataset_ids: [...new Set(draft.datasetIds)],
  };
}
