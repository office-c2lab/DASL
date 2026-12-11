import { canViewDataset } from '../../admin/datasets/datasetAccess.js';
import { getDatasetPurpose } from '../../admin/datasets/datasetPurpose.js';
import { managementMissions } from './missionManagementData.js';
import { getProfessorMissionDetail } from './missionDetailData.js';
import { missionDeliverables } from '../../student/missions/shared/missionDeliverables.js';

export const missionCategories = [
  ...new Set(managementMissions.map(mission => mission.category)),
  '기타',
];

export function getMissionRegistrationDatasets(datasets, actor, purpose) {
  return datasets.filter(
    dataset =>
      canViewDataset(dataset, actor) &&
      (!purpose || getDatasetPurpose(dataset) === purpose) &&
      dataset.active &&
      dataset.versions?.some(version => version.id === dataset.currentVersionId)
  );
}

export function getMissionCopyAssignments(detail, datasets, actor) {
  const eligible = new Set(
    getMissionRegistrationDatasets(datasets, actor).map(dataset => dataset.id)
  );
  return (detail?.datasets ?? []).filter(
    item =>
      item.version &&
      (item.reference ||
        (eligible.has(item.id) && getDatasetPurpose(item.dataset) === item.purpose))
  );
}

export function deleteProfessorMission(data, id, actor, submissions = {}) {
  const missions = data.professorMissions ?? managementMissions;
  if (
    actor.role !== 'professor' ||
    !actor.account ||
    !missions.some(mission => mission.id === id && mission.ownerAccount === actor.account)
  )
    throw new Error('본인 미션만 삭제할 수 있습니다.');
  const hasSubmission = Object.entries(submissions).some(([key, entries]) => {
    try {
      return JSON.parse(key)[1] === id && entries?.length > 0;
    } catch {
      return false;
    }
  });
  if (hasSubmission || data.auxiliary?.results?.some(result => result.missionId === id))
    throw new Error('제출된 실습 결과가 있는 미션은 삭제할 수 없습니다.');
  return {
    ...data,
    professorMissions: missions.filter(mission => mission.id !== id),
    ...(data.professorMissionAssignments
      ? {
          professorMissionAssignments: data.professorMissionAssignments.filter(
            item => item.missionId !== id
          ),
        }
      : {}),
    datasets: data.datasets.map(dataset => {
      const remaining = (dataset.missions ?? []).filter(mission => mission.id !== id);
      return remaining.length === (dataset.missions ?? []).length
        ? dataset
        : { ...dataset, missions: remaining };
    }),
  };
}

const text = value => String(value ?? '').trim();

export function normalizeMissionRegistration(draft) {
  return {
    title: text(draft.title),
    category: text(draft.category),
    description: text(draft.description),
    visibility: draft.visibility,
    datasetIds: [...new Set(draft.datasetIds ?? [])],
    linkageDatasetIds: [...new Set(draft.linkageDatasetIds ?? [])],
    overview: {
      background: text(draft.background),
      institution: text(draft.institution),
      department: text(draft.department),
      role: text(draft.role),
      goals: (draft.goals ?? []).map(row => text(row.value)),
      instructions: (draft.instructions ?? []).map(row => ({
        title: text(row.title),
        description: text(row.description),
        ...(Array.isArray(row.analysisScope)
          ? { analysisScope: structuredClone(row.analysisScope) }
          : {}),
      })),
      deliverables: missionDeliverables.map(item => ({ ...item })),
    },
  };
}

export function validateMissionRegistration(draft, datasets, actor, retained = []) {
  const mission = normalizeMissionRegistration(draft);
  const errors = [];
  for (const [key, label] of [
    ['title', '미션명'],
    ['category', '분야'],
    ['description', '미션 소개'],
  ]) {
    if (!mission[key]) errors.push(`${label}을 입력해 주세요.`);
  }
  if (mission.category && !missionCategories.includes(mission.category))
    errors.push('분야를 다시 선택해 주세요.');
  if (!mission.overview.background) errors.push('실습 배경을 입력해 주세요.');
  for (const [key, label] of [
    ['institution', '소속 기관'],
    ['department', '담당 부서'],
    ['role', '수행 역할'],
  ]) {
    if (!mission.overview[key]) errors.push(`${label}을 입력해 주세요.`);
  }
  if (!['public', 'private'].includes(mission.visibility))
    errors.push('공개 상태를 선택해 주세요.');
  if (!mission.overview.goals.length || mission.overview.goals.some(goal => !goal))
    errors.push('실습 수행 목표를 한 개 이상 작성하고 빈 항목을 채워 주세요.');
  for (const [key, label] of [['instructions', '세부 수행 안내']]) {
    if (
      !mission.overview[key].length ||
      mission.overview[key].some(row => !row.title || !row.description)
    )
      errors.push(`${label}의 제목과 설명을 한 개 이상 작성하고 빈 항목을 채워 주세요.`);
  }
  const available = new Set([
    ...getMissionRegistrationDatasets(datasets, actor).map(dataset => dataset.id),
    ...retained.map(item => item.id),
  ]);
  if (!mission.datasetIds.length) errors.push('실습용 데이터셋을 한 개 이상 선택해 주세요.');
  if (mission.datasetIds.some(id => mission.linkageDatasetIds.includes(id)))
    errors.push('같은 데이터셋을 실습용과 연계용으로 중복 지정할 수 없습니다.');
  if ([...mission.datasetIds, ...mission.linkageDatasetIds].some(id => !available.has(id)))
    errors.push('선택한 데이터셋의 활성 상태와 접근 권한을 다시 확인해 주세요.');
  const practiceIds = new Set([
    ...getMissionRegistrationDatasets(datasets, actor, 'practice').map(dataset => dataset.id),
    ...retained.filter(item => item.purpose === 'practice').map(item => item.id),
  ]);
  const linkageIds = new Set([
    ...getMissionRegistrationDatasets(datasets, actor, 'linkage').map(dataset => dataset.id),
    ...retained.filter(item => item.purpose === 'linkage').map(item => item.id),
  ]);
  if (
    mission.datasetIds.some(id => available.has(id) && !practiceIds.has(id)) ||
    mission.linkageDatasetIds.some(id => available.has(id) && !linkageIds.has(id))
  )
    errors.push('데이터셋 관리에서 지정한 실습용·연계용 용도에 맞게 선택해 주세요.');
  return errors;
}

export function updateProfessorMission(data, id, draft, actor, updatedAt) {
  const missions = data.professorMissions ?? managementMissions;
  const detail = getProfessorMissionDetail(missions, id, data.datasets, actor);
  if (!detail) throw new Error('본인 미션만 수정할 수 있습니다.');
  const errors = validateMissionRegistration(draft, data.datasets, actor, detail.datasets);
  if (errors.length) throw new Error(errors[0]);
  const content = normalizeMissionRegistration(draft);
  const selectedIds = [...content.datasetIds, ...content.linkageDatasetIds];
  const datasetVersions = Object.fromEntries(
    selectedIds.map(datasetId => {
      const purpose = content.linkageDatasetIds.includes(datasetId) ? 'linkage' : 'practice';
      const retained = detail.datasets.find(
        item => item.id === datasetId && item.purpose === purpose
      );
      return [
        datasetId,
        retained
          ? (detail.mission.datasetVersions?.[datasetId] ?? retained.version?.id ?? null)
          : data.datasets.find(dataset => dataset.id === datasetId).currentVersionId,
      ];
    })
  );
  const updated = {
    ...detail.mission,
    ...content,
    overview: { ...detail.overview, ...content.overview },
    datasetVersions,
    datasetCount: selectedIds.length,
    professor: actor.name || detail.mission.professor || actor.account,
    updatedAt,
  };
  return {
    ...data,
    professorMissions: missions.map(mission => (mission.id === id ? updated : mission)),
    datasets: data.datasets.map(dataset => {
      const previous = dataset.missions?.find(mission => mission.id === id);
      const remaining = (dataset.missions ?? []).filter(mission => mission.id !== id);
      if (!selectedIds.includes(dataset.id))
        return previous ? { ...dataset, missions: remaining } : dataset;
      const version = dataset.versions.find(item => item.id === datasetVersions[dataset.id]);
      return {
        ...dataset,
        missions: [
          ...remaining,
          {
            ...previous,
            id,
            name: updated.title,
            professor: updated.professor,
            professorAccount: updated.ownerAccount,
            purpose: content.linkageDatasetIds.includes(dataset.id) ? 'linkage' : 'practice',
            versionNumber: version?.version ?? previous?.versionNumber ?? null,
            status: previous?.status ?? 'active',
          },
        ],
      };
    }),
  };
}

export function registerProfessorMission(data, draft, actor, { id, createdAt, copyFrom }) {
  if (actor.role !== 'professor' || !actor.account)
    throw new Error('교수자 로그인 정보를 확인해 주세요.');
  const missions = data.professorMissions ?? managementMissions;
  const source = copyFrom
    ? getProfessorMissionDetail(missions, copyFrom, data.datasets, actor)
    : null;
  if (copyFrom && !source) throw new Error('복제할 미션을 찾을 수 없거나 복제 권한이 없습니다.');
  const retained = source ? getMissionCopyAssignments(source, data.datasets, actor) : [];
  const errors = validateMissionRegistration(draft, data.datasets, actor, retained);
  if (errors.length) throw new Error(errors[0]);
  if (!id || missions.some(mission => mission.id === id))
    throw new Error('이미 등록된 미션입니다.');
  const content = normalizeMissionRegistration(draft);
  const allDatasetIds = [...content.datasetIds, ...content.linkageDatasetIds];
  const datasetVersions = Object.fromEntries(
    allDatasetIds.map(datasetId => {
      const purpose = content.linkageDatasetIds.includes(datasetId) ? 'linkage' : 'practice';
      const original = retained.find(item => item.id === datasetId && item.purpose === purpose);
      return [
        datasetId,
        original?.version.id ??
          data.datasets.find(dataset => dataset.id === datasetId).currentVersionId,
      ];
    })
  );
  const providedLinkageReferences = retained
    .filter(item => item.reference && content.linkageDatasetIds.includes(item.id))
    .map(item => structuredClone(item.dataset));
  const mission = {
    ...content,
    ...(source ? { overview: { ...source.overview, ...content.overview } } : {}),
    id,
    createdAt,
    ownerAccount: actor.account,
    professor: actor.name || actor.account,
    datasetCount: allDatasetIds.length,
    totalSteps: 7,
    datasetVersions,
    ...(providedLinkageReferences.length ? { providedLinkageReferences } : {}),
  };
  return {
    ...data,
    professorMissions: [mission, ...missions],
    datasets: data.datasets.map(dataset =>
      allDatasetIds.includes(dataset.id)
        ? {
            ...dataset,
            missions: [
              ...(dataset.missions ?? []),
              {
                id,
                name: mission.title,
                professor: mission.professor,
                professorAccount: actor.account,
                purpose: content.linkageDatasetIds.includes(dataset.id) ? 'linkage' : 'practice',
                versionNumber: dataset.versions.find(
                  version => version.id === datasetVersions[dataset.id]
                ).version,
                status: 'active',
              },
            ],
          }
        : dataset
    ),
  };
}

export function setProfessorMissionVisibility(missions, id, isPublic, actor) {
  const mission = missions.find(item => item.id === id);
  if (actor.role !== 'professor' || !actor.account || mission?.ownerAccount !== actor.account)
    throw new Error('본인 미션만 변경할 수 있습니다.');
  if (mission.visibility === 'draft')
    throw new Error('등록을 완료한 미션만 공개 상태를 변경할 수 있습니다.');
  return missions.map(item =>
    item.id === id ? { ...item, visibility: isPublic ? 'public' : 'private' } : item
  );
}
