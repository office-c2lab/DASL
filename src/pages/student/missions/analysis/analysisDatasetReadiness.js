import { getDatasetProgress } from '../shared/missionProgress.js';
import {
  getCurrentPreprocessingSession,
  getPreprocessingSourceId,
} from '../preprocessing/missionPreprocessing.js';
import { getMissionDatasetKey } from '../profiling/missionProfiling.js';
export function getAnalysisDatasetReadiness(dataset, studentId, missionId, state) {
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
