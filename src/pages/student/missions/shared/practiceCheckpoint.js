import { studentMissionNavigation } from '../../../../routes/studentMissionNavigation.js';
import { getStudentPracticeMission } from './studentMissionCatalog.js';
import { normalizeAnalysisWorkspace } from '../analysis/missionAnalysisState.js';
import { missionSteps } from './missionUiConfig.js';

export const missionWorkFields = [
  'profilingRuns',
  'profilingDrafts',
  'profilingReviews',
  'qualityIssues',
  'qualityReviewSessions',
  'qualityReviewDrafts',
  'qualityReviewDraftBank',
  'qualityReviewSummaries',
  'governanceReviews',
  'governanceDecisionHistory',
  'preprocessingSessions',
  'preprocessingConditionHistory',
];
const workFields = {
  analysisState: ['workspaces', 'runs', 'completions'],
  dashboardState: ['drafts', 'saved'],
  submissionState: ['drafts', 'submissions', 'edits', 'revisions'],
};

function belongsToMission(key, studentId, missionId) {
  try {
    const parts = JSON.parse(key);
    return Array.isArray(parts) && parts[0] === studentId && parts[1] === missionId;
  } catch {
    return false;
  }
}

export function sliceStudentMissionWork(work, studentId, missionId) {
  const state = work.missionState ?? {};
  const missionState = Object.fromEntries(
    missionWorkFields.map(field => [
      field,
      Object.fromEntries(
        Object.entries(state[field] ?? {}).filter(([key]) =>
          belongsToMission(key, studentId, missionId)
        )
      ),
    ])
  );
  for (const field of ['datasetSelections']) {
    const value = state[field]?.[studentId]?.[missionId];
    missionState[field] = value === undefined ? {} : { [studentId]: { [missionId]: value } };
  }
  const key = JSON.stringify([studentId, missionId]);
  return structuredClone({
    missionState,
    ...Object.fromEntries(
      Object.entries(workFields).map(([store, fields]) => [
        store,
        Object.fromEntries(
          fields.map(field => [
            field,
            work[store]?.[field]?.[key] === undefined ? {} : { [key]: work[store][field][key] },
          ])
        ),
      ])
    ),
  });
}

export function hasStudentMissionWork(work, studentId, missionId) {
  const selected = sliceStudentMissionWork(work, studentId, missionId);
  return Object.values(selected).some(store =>
    Object.values(store).some(value => Object.keys(value).length > 0)
  );
}

export function saveStudentCheckpoint(data, actor, missionId, step, work, progress, savedAt) {
  const student = data.users.find(
    user => user.role === 'student' && user.username === actor.account && user.status === 'active'
  );
  if (actor.role !== 'student' || !student) throw new Error('학생 로그인 정보를 확인해 주세요.');
  if (!getStudentPracticeMission(data, missionId, student.id))
    throw new Error('저장할 미션을 찾을 수 없습니다.');
  if (!Object.hasOwn(studentMissionNavigation, step))
    throw new Error('저장할 실습 단계를 확인해 주세요.');
  const key = JSON.stringify([student.id, missionId]);
  return {
    ...data,
    studentPracticeRounds: {
      ...data.studentPracticeRounds,
      [key]: data.studentPracticeRounds?.[key] ?? {
        currentNumber: 1,
        startedAt: savedAt,
        history: [],
      },
    },
    studentPracticeSnapshots: {
      ...data.studentPracticeSnapshots,
      [key]: {
        studentId: student.id,
        missionId,
        step: step === 'rounds' ? (data.studentPracticeSnapshots?.[key]?.step ?? 'dataset') : step,
        savedAt,
        progress: {
          status: progress.status,
          completedSteps: progress.completedSteps,
          totalSteps: missionSteps.length,
          hasSubmission: progress.hasSubmission,
          submittedAt: progress.submittedAt,
        },
        work: sliceStudentMissionWork(work, student.id, missionId),
      },
    },
  };
}

export function mergeRestoredMissionWork(current, saved) {
  const result = {};
  for (const [field, values] of Object.entries(saved)) {
    result[field] = ['datasetSelections'].includes(field)
      ? Object.fromEntries(
          [...new Set([...Object.keys(current[field] ?? {}), ...Object.keys(values)])].map(
            studentId => [studentId, { ...current[field]?.[studentId], ...values[studentId] }]
          )
        )
      : field === 'workspaces'
        ? Object.fromEntries(
            Object.entries({ ...current[field], ...values }).map(([key, workspace]) => [
              key,
              normalizeAnalysisWorkspace(workspace),
            ])
          )
        : { ...current[field], ...values };
  }
  return structuredClone(result);
}

export function replaceRestoredMissionWork(current, saved, studentId, missionId) {
  const cleared = {};
  for (const [field, values] of Object.entries(current)) {
    if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
    if (field === 'datasetSelections') {
      const selected = Object.fromEntries(
        Object.entries(values[studentId] ?? {}).filter(([id]) => id !== missionId)
      );
      cleared[field] = { ...values, [studentId]: selected };
    } else {
      cleared[field] = Object.fromEntries(
        Object.entries(values).filter(([key]) => !belongsToMission(key, studentId, missionId))
      );
    }
  }
  return { ...cleared, ...mergeRestoredMissionWork({ ...current, ...cleared }, saved) };
}
