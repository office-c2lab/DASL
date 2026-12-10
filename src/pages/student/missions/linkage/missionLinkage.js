import { getDatasetProgress } from '../shared/missionProgress.js';
import {
  getCurrentPreprocessingSession,
  getPreprocessingSourceId,
} from '../preprocessing/missionPreprocessing.js';
import { getMissionDatasetKey } from '../profiling/missionProfiling.js';
import { getProvidedLinkageReference } from './missionLinkageReferences.js';

export function getLinkageDatasetReadiness(dataset, studentId, missionId, state) {
  if (dataset.origin === 'linkage-reference') {
    const reference = getProvidedLinkageReference(dataset, missionId);
    return {
      allowed: Boolean(reference),
      reason: reference ? '' : '현재 실습에 제공된 연계용 데이터셋이 아닙니다.',
      fingerprint: reference
        ? JSON.stringify([
            'linkage-reference',
            missionId,
            reference.currentVersionId,
            reference.versions[0].fileAssetId,
          ])
        : null,
    };
  }
  const key = getMissionDatasetKey(studentId, missionId, dataset.id);
  const progress = getDatasetProgress(dataset, studentId, missionId, state);
  const session = getCurrentPreprocessingSession(dataset, key, state);
  const allowed = dataset.active && progress.completedSteps >= 3;
  return {
    allowed: Boolean(allowed),
    reason: allowed
      ? ''
      : session?.editing
        ? '전처리 수정 중입니다. 결과를 저장해 주세요.'
        : '프로파일링과 보안 및 거버넌스 검토를 포함해 전처리까지 완료해 주세요.',
    fingerprint: allowed
      ? JSON.stringify([getPreprocessingSourceId(dataset, key, state), session.operations])
      : null,
  };
}

export function getMissionLinkageSelection(datasets, studentId, missionId, state) {
  const saved = state.linkageSelections?.[studentId]?.[missionId] ?? {};
  const entries = datasets.map(dataset => {
    const readiness = getLinkageDatasetReadiness(dataset, studentId, missionId, state);
    return {
      dataset,
      ...readiness,
      selected: readiness.allowed && saved[dataset.id] === readiness.fingerprint,
    };
  });
  const selected = entries.filter(entry => entry.selected).map(entry => entry.dataset);
  return {
    entries,
    selected,
    canConfigure:
      selected.length >= 2 && selected.some(dataset => dataset.origin !== 'linkage-reference'),
  };
}

export function getMissionLinkageEntryAccess(datasets, studentId, missionId, state) {
  const selection = state.datasetSelections?.[studentId]?.[missionId];
  const selectedId = Array.isArray(selection) ? selection[0] : selection;
  const dataset = datasets.find(
    item => item.id === selectedId && item.origin !== 'linkage-reference'
  );
  if (!dataset) return { allowed: false, reason: '실습에 사용할 데이터셋을 먼저 선택해 주세요.' };
  return { dataset, ...getLinkageDatasetReadiness(dataset, studentId, missionId, state) };
}
