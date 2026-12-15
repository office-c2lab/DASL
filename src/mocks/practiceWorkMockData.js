import Papa from 'papaparse';
import { createSubmissionArtifacts } from '../pages/student/missions/submission/submissionArtifacts.js';
import { managementMissions } from '../pages/professor/missions/missionManagementData.js';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData.js';
import { runMissionProfiling } from '../pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../pages/student/missions/profiling/missionReviewScope.js';
import { getQualityEvidence } from '../pages/student/missions/profiling/missionReviewEvidence.js';
import {
  getPreprocessingSourceId,
  replayPreprocessing,
} from '../pages/student/missions/preprocessing/missionPreprocessing.js';
import { getAnalysisDatasetReadiness } from '../pages/student/missions/analysis/analysisDatasetReadiness.js';
import { runMissionNoCodeAnalysis } from '../pages/student/missions/analysis/missionNoCodeAnalysis.js';
import { getAnalysisTargets } from '../pages/student/missions/analysis/missionAnalysis.js';
import { createAnalysisSourceSnapshot } from '../pages/student/missions/analysis/missionAnalysisState.js';

export const practiceWorkSeed = 'practice-work-examples-v2';
const defaultSavedAt = '2026-12-11T05:00:00Z';
const stages = [
  'profiling',
  'governance',
  'preprocessing',
  'analysis',
  'visualization',
  'submission',
];

function makeSnapshot(data, assignment, mission, files, { savedAt = defaultSavedAt } = {}) {
  const progress = assignment.practiceProgress;
  const completed = progress.completedSteps;
  const studentId = assignment.studentId;
  const key = JSON.stringify([studentId, mission.id]);
  const dataset = (
    Array.isArray(mission.datasetIds)
      ? mission.datasetIds
          .map(id => data.datasets.find(item => item.id === id && item.active))
          .filter(Boolean)
      : getMissionDatasets(mission.id, data.datasets)
  )[0];
  if (!dataset) return null;
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  const file = files.get(version?.fileAssetId);
  if (!file) return null;
  const table = Papa.parse(file.content, { skipEmptyLines: 'greedy' }).data;
  const prefix = `mock-work:${studentId}:${mission.id}`;
  const datasetKey = JSON.stringify([studentId, mission.id, dataset.id]);
  const run = {
    id: `${prefix}:profiling`,
    ...runMissionProfiling(
      dataset,
      version.columns,
      ['missing', 'duplicates', 'unique', 'statistics', 'distribution'],
      table
    ),
    createdAt: savedAt,
  };
  const target = getAnalysisReviewTarget(run);
  const judgment = {
    id: `${prefix}:quality`,
    ...target,
    runId: run.id,
    versionId: version.id,
    judgment: 'none',
    notes:
      '지역·연도별 반복값은 집계 단위를 나타냅니다. 수치 컬럼의 결측값을 확인하고 전처리에서 보완한 뒤 지역별 지표를 비교합니다.',
    evidence: getQualityEvidence(run, target.column, target.type),
    reviewState: 'valid',
  };
  const classifications = Object.fromEntries(version.columns.map(column => [column, 'general']));
  const decision = {
    sensitivity: 'public',
    allowedUses: ['internalAnalysis', 'aggregateAnalysis'],
    rationale:
      '공개된 지역 단위 집계 자료로 개인 식별정보가 없습니다. 동일한 집계 기준으로 분석하고 출처와 기준연도를 함께 표기합니다.',
  };
  const governance = {
    columns: version.columns,
    fileAssetId: version.fileAssetId,
    classifications,
    decision,
    completed: completed >= 2,
    editing: false,
    ...(completed >= 2 ? { registered: { classifications, decision } } : {}),
  };
  const missionState = {
    datasetSelections: { [studentId]: { [mission.id]: dataset.id } },
    profilingRuns: { [datasetKey]: run },
    profilingDrafts: { [datasetKey]: { columns: run.columns, checks: run.checks } },
    profilingReviews: { [datasetKey]: { runId: run.id } },
    qualityIssues: { [datasetKey]: [judgment] },
    governanceReviews: { [datasetKey]: { [version.id]: governance } },
  };
  const numeric = run.profiles.find(
    profile => ['integer', 'real'].includes(profile.type) && !/연도|년도|year/iu.test(profile.name)
  );
  const operations = [
    {
      kind: 'role',
      column: version.columns.includes('지역') ? '지역' : version.columns[0],
      role: 'dimension',
    },
    ...(numeric
      ? [
          { kind: 'role', column: numeric.name, role: 'measure' },
          ...(numeric.missing ? [{ kind: 'missing', column: numeric.name, method: 'mean' }] : []),
        ]
      : []),
    { kind: 'duplicate', column: '__all__', method: 'remove' },
  ];
  const work = { missionState, analysisState: {}, dashboardState: {}, submissionState: {} };
  if (completed >= 2) {
    const sourceId = getPreprocessingSourceId(dataset, datasetKey, missionState);
    missionState.preprocessingSessions = {
      [datasetKey]: {
        sourceId,
        operations,
        completed: completed >= 3,
        editing: false,
        ...(completed >= 3 ? { registered: { operations } } : {}),
      },
    };
  }
  if (completed >= 3) {
    const processed = replayPreprocessing(version.columns, table.slice(1), operations);
    const readiness = getAnalysisDatasetReadiness(dataset, studentId, mission.id, missionState);
    const inputs = [
      {
        ...processed,
        id: dataset.id,
        name: dataset.name,
        versionId: version.id,
        fingerprint: readiness.fingerprint,
        classifications,
        dataUnit: 'aggregate',
        fileAssetId: version.fileAssetId,
        preprocessingOperations: operations,
      },
    ];
    if (completed >= 3) {
      const targetData = getAnalysisTargets(mission, inputs)[0];
      const fingerprint = targetData.fingerprint;
      const result = runMissionNoCodeAnalysis(targetData, {
        type: 'query',
        columns: processed.columns,
      });
      const analysis = {
        id: `${prefix}:analysis`,
        resultName: '지역별 생활 지표 비교',
        status: 'success',
        method: 'basic',
        analysisType: 'query',
        targetId: targetData.id,
        targetName: dataset.name,
        columns: processed.columns,
        filters: [],
        groupBy: [],
        aggregations: [],
        dimension: '',
        fingerprint,
        sourceSnapshot: createAnalysisSourceSnapshot(targetData, [dataset]),
        result,
        createdAt: savedAt,
        ...(completed >= 4 ? { completedAt: savedAt } : {}),
      };
      work.analysisState = {
        runs: { [key]: [analysis] },
        workspaces: {
          [key]: {
            selection: { id: targetData.id, fingerprint },
            analysisMethod: 'basic',
            analysisType: 'query',
            columns: analysis.columns,
            groupBy: [],
            filters: [],
            aggregations: [],
            dimension: '',
            activeRunId: analysis.id,
          },
        },
        ...(completed >= 4
          ? { completions: { [key]: { runId: analysis.id, completedAt: savedAt } } }
          : {}),
      };
      if (completed >= 4) {
        const dashboard = {
          title: `${mission.title} 결과`,
          widgets: [
            {
              id: `${prefix}:heading`,
              type: 'heading',
              text: '지역별 생활 지표 비교',
              autoHeight: true,
              layout: { x: 0, y: 0, w: 12, h: 2 },
            },
            {
              id: `${prefix}:chart`,
              type: 'bar',
              title: '지역별 평균 지표',
              runId: analysis.id,
              xColumn: '0',
              yColumn: '1',
              color: 'primary',
              legend: true,
              axis: true,
              layout: { x: 0, y: 2, w: 12, h: 9 },
            },
            {
              id: `${prefix}:table`,
              type: 'table',
              title: '분석 결과표',
              runId: analysis.id,
              layout: { x: 0, y: 11, w: 12, h: 9 },
            },
          ],
        };
        const savedDashboard = {
          dashboard,
          runs: [analysis],
          completedRunId: analysis.id,
          savedAt,
        };
        work.dashboardState = {
          drafts: { [key]: dashboard },
          ...(completed >= 5 ? { saved: { [key]: savedDashboard } } : {}),
        };
        if (completed >= 5) {
          const report = {
            datasetId: dataset.id,
            sharingDecision: 'public',
            sharingReason:
              '개인을 직접 식별할 수 없는 지역 단위 집계 결과이며, 재식별 위험을 검토하였습니다.',
            interpretation: `${dataset.name}의 지역별 평균 지표를 생활환경 참고 지표와 비교했습니다. 지역마다 지표의 규모와 분포에 차이가 있으며, 단순 순위보다 기준연도와 집계 범위를 함께 살펴볼 필요가 있습니다.`,
            implications:
              '상대적으로 지표가 낮은 지역을 우선 점검하고, 인구 규모와 시설 접근성을 함께 고려한 지원 방안을 검토합니다. 집계 자료만으로 개인이나 개별 시설의 특성을 판단하지 않습니다.',
          };
          work.submissionState =
            completed >= 6
              ? {
                  submissions: {
                    [key]: [
                      {
                        id: `${prefix}:submission`,
                        title: `${mission.title} 보고서`,
                        report,
                        savedDashboard,
                        submittedAt: savedAt,
                      },
                    ],
                  },
                }
              : { drafts: { [key]: report } };
        }
      }
    }
  }
  const submitted = work.submissionState.submissions?.[key]?.[0];
  if (submitted)
    submitted.artifacts = createSubmissionArtifacts({
      mission,
      student: data.users.find(user => user.id === studentId) ?? { id: studentId },
      professorName: data.users.find(user => user.username === mission.ownerAccount)?.name,
      dataset,
      missionState,
      analysisState: work.analysisState,
      savedDashboard: submitted.savedDashboard,
      sourceTable: table,
    });
  return {
    source: practiceWorkSeed,
    studentId,
    missionId: mission.id,
    savedAt,
    step: stages[Math.min(completed, stages.length - 1)],
    progress: {
      ...progress,
      hasSubmission: completed >= 6,
      ...(completed >= 6 ? { submittedAt: savedAt } : {}),
    },
    work,
    ...(progress.status === 'reviewed'
      ? {
          review: {
            content:
              '집계 기준과 출처를 명확하게 제시했습니다. 지역별 규모 차이를 해석할 때 인구 대비 지표도 함께 비교하면 좋겠습니다.',
            reviewedAt: savedAt,
          },
        }
      : {}),
  };
}

export function mergePracticeWorkMocks(envelope, files) {
  if (envelope.seededCatalogs?.includes(practiceWorkSeed)) return envelope;
  const data = envelope.data;
  const snapshots = { ...data.studentPracticeSnapshots };
  const missions = data.professorMissions ?? managementMissions;
  for (const assignment of data.professorMissionAssignments ?? []) {
    const key = JSON.stringify([assignment.studentId, assignment.missionId]);
    if (
      Object.hasOwn(snapshots, key) ||
      !assignment.practiceProgress?.completedSteps ||
      assignment.practiceProgress.status === 'notStarted'
    )
      continue;
    const mission = missions.find(item => item.id === assignment.missionId);
    if (
      !mission ||
      !data.users.some(user => user.role === 'student' && user.id === assignment.studentId)
    )
      continue;
    try {
      const snapshot = makeSnapshot(data, assignment, mission, files);
      if (snapshot) snapshots[key] = snapshot;
    } catch {
      // Customized or removed source versions must not prevent opening existing data.
    }
  }
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), practiceWorkSeed],
    data: { ...data, studentPracticeSnapshots: snapshots },
  };
}

export const inProgressExamplesSeed = 'practice-in-progress-examples-v1';
const inProgressExamples = [
  {
    studentId: 'user-student02',
    missionId: 'chuncheon-population',
    completedSteps: 2,
    savedAt: '2026-12-15T00:15:00Z',
  },
  {
    studentId: 'user-student05',
    missionId: 'regional-living-linkage',
    completedSteps: 4,
    savedAt: '2026-12-15T00:00:00Z',
  },
];

export function mergeInProgressPracticeMocks(envelope, files) {
  if (envelope.seededCatalogs?.includes(inProgressExamplesSeed)) return envelope;
  const data = envelope.data;
  const snapshots = { ...data.studentPracticeSnapshots };
  const assignments = (data.professorMissionAssignments ?? []).map(assignment => {
    const example = inProgressExamples.find(
      item => item.studentId === assignment.studentId && item.missionId === assignment.missionId
    );
    const key = JSON.stringify([assignment.studentId, assignment.missionId]);
    const defaultId = `assignment:${assignment.professorId}:${assignment.studentId}:${assignment.missionId}`;
    if (
      !example ||
      assignment.id !== defaultId ||
      assignment.assignedAt !== '2026-12-01T00:00:00Z' ||
      Object.hasOwn(snapshots, key) ||
      data.practiceReviews?.[key] ||
      assignment.practiceProgress?.status !== 'notStarted' ||
      data.auxiliary?.results?.some(
        result =>
          result.studentId === assignment.studentId && result.missionId === assignment.missionId
      )
    )
      return assignment;
    const mission = (data.professorMissions ?? managementMissions).find(
      item => item.id === assignment.missionId
    );
    if (
      !mission ||
      !data.users.some(
        user =>
          user.id === assignment.professorId &&
          user.role === 'professor' &&
          user.status === 'active' &&
          user.username === mission.ownerAccount
      ) ||
      !data.users.some(
        user =>
          user.id === assignment.studentId && user.role === 'student' && user.status === 'active'
      )
    )
      return assignment;
    const next = {
      ...assignment,
      practiceProgress: { status: 'inProgress', completedSteps: example.completedSteps },
    };
    try {
      const snapshot = makeSnapshot(data, next, mission, files, { savedAt: example.savedAt });
      if (!snapshot) return assignment;
      snapshots[key] = { ...snapshot, source: inProgressExamplesSeed };
      return next;
    } catch {
      return assignment;
    }
  });
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), inProgressExamplesSeed],
    data: {
      ...data,
      professorMissionAssignments: assignments,
      studentPracticeSnapshots: snapshots,
    },
  };
}

export const submissionExamplesSeed = 'submission-state-examples-v2';
export const submissionStateExamples = [
  { missionId: 'chuncheon-population', status: 'inProgress', completedSteps: 5 },
  { missionId: 'regional-living-linkage', status: 'submitted', completedSteps: 6 },
  { missionId: 'public-facilities', status: 'reviewed', completedSteps: 6 },
];

export function mergeSubmissionStateMocks(envelope, files) {
  if (envelope.seededCatalogs?.includes(submissionExamplesSeed)) return envelope;
  const data = envelope.data;
  const snapshots = { ...data.studentPracticeSnapshots };
  const assignments = [...(data.professorMissionAssignments ?? [])];
  const reviews = { ...data.practiceReviews };
  const reviewDrafts = { ...data.practiceReviewDrafts };
  const workResets = { ...data.practiceWorkResets };
  const professorStudents = structuredClone(data.professorStudents ?? {});
  for (const studentId of ['user-student07', 'user-student01']) {
    if (
      !data.users.some(
        user => user.id === studentId && user.role === 'student' && user.status === 'active'
      )
    )
      continue;
    for (const example of submissionStateExamples) {
      const key = JSON.stringify([studentId, example.missionId]);
      const previous = snapshots[key];
      // The requested reset applies once to Kim Minjun's account; other students keep their work.
      if (
        studentId !== 'user-student01' &&
        ((previous && !previous.source?.startsWith('practice-work-examples-')) ||
          data.practiceReviews?.[key])
      )
        continue;
      const mission = (data.professorMissions ?? managementMissions).find(
        item => item.id === example.missionId
      );
      const professor = data.users.find(
        user =>
          user.role === 'professor' &&
          user.status === 'active' &&
          user.username === mission?.ownerAccount
      );
      if (!mission || mission.visibility !== 'public' || !professor) continue;
      const existing = assignments.find(
        item =>
          item.studentId === studentId &&
          item.missionId === mission.id &&
          item.professorId === professor.id
      );
      const assignment = {
        ...existing,
        id: existing?.id ?? `assignment:${professor.id}:${studentId}:${mission.id}`,
        professorId: professor.id,
        studentId,
        missionId: mission.id,
        assignedAt: existing?.assignedAt ?? '2026-12-14T00:00:00Z',
        practiceProgress: { status: example.status, completedSteps: example.completedSteps },
      };
      let snapshot;
      try {
        snapshot = makeSnapshot(data, assignment, mission, files, {
          savedAt: '2026-12-14T11:30:00Z',
        });
      } catch {
        continue;
      }
      if (!snapshot) continue;
      snapshot.source = submissionExamplesSeed;
      if (snapshot.review)
        snapshot.review = {
          ...snapshot.review,
          professorAccount: professor.username,
          reviewedAt: '2026-12-14T12:00:00Z',
          content:
            '데이터의 구조와 품질을 적절하게 검토하였으며, 지역별 특성에 대한 분석도 충실하게 수행하였습니다.\n\n분석 결과를 시각화한 대시보드는 지역 간 차이를 이해하기 쉽게 구성되어 있습니다.\n\n다만 인구 규모와 지역별 지표의 관계를 조금 더 구체적으로 해석하고, 이를 바탕으로 개선 방향을 제안하면 더욱 완성도 높은 분석이 될 것으로 생각합니다.',
        };
      snapshots[key] = snapshot;
      if (studentId === 'user-student01') {
        workResets[key] = submissionExamplesSeed;
        delete reviews[key];
        delete reviewDrafts[key];
      }
      if (snapshot.review)
        reviews[key] = { ...snapshot.review, submittedAt: snapshot.progress.submittedAt };
      if (existing) assignments[assignments.indexOf(existing)] = assignment;
      else assignments.push(assignment);
      professorStudents[professor.id] = [
        ...new Set([...(professorStudents[professor.id] ?? []), studentId]),
      ];
    }
  }
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), submissionExamplesSeed],
    data: {
      ...data,
      professorStudents,
      practiceReviews: reviews,
      practiceReviewDrafts: reviewDrafts,
      practiceWorkResets: workResets,
      professorMissionAssignments: assignments,
      studentPracticeSnapshots: snapshots,
    },
  };
}

export const submissionArtifactsSeed = 'submission-artifact-examples-v2';
export function mergeSubmissionArtifactMocks(envelope, files) {
  if (envelope.seededCatalogs?.includes(submissionArtifactsSeed)) return envelope;
  const data = envelope.data;
  const snapshots = { ...data.studentPracticeSnapshots };
  for (const [key, snapshot] of Object.entries(snapshots)) {
    if (!/^(practice-work-examples-|submission-state-examples-)/.test(snapshot.source ?? ''))
      continue;
    const entries = snapshot.work?.submissionState?.submissions?.[key];
    if (
      !entries?.some(
        entry => entry.id?.startsWith('mock-work:') && (entry.artifacts?.schemaVersion ?? 0) < 2
      )
    )
      continue;
    const mission = (data.professorMissions ?? managementMissions).find(
      item => item.id === snapshot.missionId
    );
    if (!mission) continue;
    const submissions = entries.map(submission => {
      if (
        (submission.artifacts?.schemaVersion ?? 0) >= 2 ||
        !submission.id?.startsWith('mock-work:')
      )
        return submission;
      const source = submission.savedDashboard?.runs?.[0]?.sourceSnapshot;
      const dataset = data.datasets.find(item => item.id === source?.datasetId);
      if (!dataset) return submission;
      const version = dataset.versions.find(item => item.id === source.versionId);
      const file = files.get(version?.fileAssetId);
      try {
        return {
          ...submission,
          artifacts: createSubmissionArtifacts({
            mission,
            student: data.users.find(user => user.id === snapshot.studentId) ?? {
              id: snapshot.studentId,
            },
            professorName: data.users.find(user => user.username === mission.ownerAccount)?.name,
            dataset,
            missionState: snapshot.work.missionState,
            analysisState: snapshot.work.analysisState,
            savedDashboard: submission.savedDashboard,
            sourceTable: file ? Papa.parse(file.content, { skipEmptyLines: 'greedy' }).data : null,
          }),
        };
      } catch {
        return submission;
      }
    });
    snapshots[key] = {
      ...snapshot,
      work: {
        ...snapshot.work,
        submissionState: {
          ...snapshot.work.submissionState,
          submissions: { ...snapshot.work.submissionState.submissions, [key]: submissions },
        },
      },
    };
  }
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), submissionArtifactsSeed],
    data: { ...data, studentPracticeSnapshots: snapshots },
  };
}
