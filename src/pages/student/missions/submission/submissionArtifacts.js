import { normalizeDatasetTable } from '../../../../services/profiling/table.js';
import {
  replayPreprocessing,
  preprocessingTools,
  isMissingValue,
} from '../preprocessing/missionPreprocessing.js';
import { getCompletedAnalysisRuns } from '../analysis/missionAnalysisResultsList.js';

export const submissionArtifactSections = [
  {
    id: 'quality',
    label: '데이터 품질 및 보안성 판단',
    description: '데이터 품질 및 원본 데이터의 민감도·활용 범위 판단',
  },
  { id: 'execution', label: '분석 조건 및 수행 내역', description: '전처리 및 분석 결과' },
  { id: 'dashboard', label: '분석 대시보드', description: '데이터 시각화 결과' },
  {
    id: 'report',
    label: '최종 분석 보고서',
    description: '결과 해석·시사점 및 분석 결과의 공유·반출 가능 여부',
  },
];

export function createSubmissionArtifacts({
  mission,
  student,
  professorName,
  dataset,
  missionState = {},
  analysisState = {},
  savedDashboard,
  sourceTable,
}) {
  const key = JSON.stringify([student.id, mission.id]);
  const datasetKey = JSON.stringify([student.id, mission.id, dataset.id]);
  const sourceRun = savedDashboard.runs?.find(run => run.sourceSnapshot?.datasetId === dataset.id);
  const source = sourceRun?.sourceSnapshot;
  const version = dataset.versions?.find(item => item.id === source?.versionId);
  const candidate = missionState.profilingRuns?.[datasetKey];
  const profiling = candidate?.versionId === version?.id ? candidate : null;
  const review = missionState.governanceReviews?.[datasetKey]?.[version?.id];
  const governance = review?.registered ?? (review?.completed && !review.editing ? review : null);
  const storedOperations = source?.preprocessingOperations ?? [];
  const session = missionState.preprocessingSessions?.[datasetKey];
  const operations =
    sourceRun?.id?.startsWith('mock-work:') && !storedOperations.length
      ? (session?.registered?.operations ?? session?.operations ?? [])
      : storedOperations;
  const original = sourceTable ? normalizeDatasetTable(sourceTable) : null;
  let processed = null;
  if (original) processed = replayPreprocessing(original.columns, original.rows, operations);
  const runs = [
    ...new Map(
      [
        ...getCompletedAnalysisRuns(analysisState.runs?.[key], analysisState.completions?.[key]),
        ...(savedDashboard.runs ?? []),
      ]
        .filter(run => run.sourceSnapshot?.datasetId === dataset.id)
        .map(run => [run.id, run])
    ).values(),
  ];
  const profiles = profiling?.profiles ?? [];
  return structuredClone({
    schemaVersion: 2,
    mission: { id: mission.id, title: mission.title },
    student: { id: student.id, name: student.name },
    professorName,
    dataset: {
      id: dataset.id,
      name: dataset.name,
      versionId: source?.versionId,
      fileAssetId: source?.fileAssetId,
      columns: version?.columns ?? source?.columns ?? [],
    },
    profiling: {
      rowCount: profiling?.rowCount ?? version?.rowCount ?? null,
      columnCount: version?.columns?.length ?? source?.columns?.length ?? 0,
      missingCount: original
        ? original.rows.reduce((total, row) => total + row.filter(isMissingValue).length, 0)
        : profiles.length && profiles.every(profile => Number.isFinite(profile.missing))
          ? profiles.reduce((sum, profile) => sum + profile.missing, 0)
          : null,
      duplicateRows: original
        ? original.rows.length - new Set(original.rows.map(row => JSON.stringify(row))).size
        : null,
      profiles,
    },
    governance: governance
      ? { classifications: governance.classifications, decision: governance.decision }
      : null,
    qualityIssues: (missionState.qualityIssues?.[datasetKey] ?? []).filter(
      issue => !issue.versionId || issue.versionId === source?.versionId
    ),
    preprocessing: {
      originalRowCount: original?.rows.length ?? version?.rowCount ?? null,
      resultRowCount: processed?.rows.length ?? source?.preparedRowCount ?? null,
      history:
        processed?.history ??
        operations.map(operation => ({
          ...operation,
          label:
            preprocessingTools.find(tool => tool.value === operation.kind)?.label ??
            (operation.kind === 'reset' ? '원본 복원' : '전처리 작업'),
          affected: null,
          rowCount: null,
        })),
    },
    analysisRuns: runs,
  });
}

export function getSubmittedArtifactSnapshot(submission, checkpoint) {
  if (!submission) return submission;
  const key = JSON.stringify([checkpoint?.studentId, checkpoint?.missionId]);
  const saved = checkpoint?.work?.submissionState?.submissions?.[key]?.find(
    item => item.id === submission.id && item.submittedAt === submission.submittedAt
  );
  const canUpgradeMock =
    submission.id?.startsWith('mock-work:') &&
    (saved?.artifacts?.schemaVersion ?? 0) > (submission.artifacts?.schemaVersion ?? 0);
  return saved?.artifacts && (!submission.artifacts || canUpgradeMock)
    ? { ...submission, artifacts: saved.artifacts }
    : submission;
}

export function getSubmittedPreprocessingOutcome(item) {
  if (item.skippedByReset) return '초기화 이전 작업';
  if (item.reverted) return '되돌린 작업';
  if (!Number.isFinite(item.affected)) return '처리 결과 미저장';
  const count = item.affected.toLocaleString('ko-KR');
  if (item.kind === 'reset') return '원본 복원';
  if (item.kind === 'role') return `${count}개 컬럼 설정`;
  if (item.kind === 'filter') return `${count}행 제외`;
  if (item.method === 'remove') return `${count}행 제거`;
  if (item.kind === 'type') return `${count}개 값 변경`;
  if (item.kind === 'missing') return `${count}개 값 대체`;
  if (item.kind === 'outlier')
    return `${count}개 이상값 ${item.method === 'check' ? '확인' : '대체'}`;
  return `${count}개 중복 행 확인`;
}
