import Papa from 'papaparse';
import { managementMissions } from '../pages/professor/missions/missionManagementData.js';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData.js';
import { runMissionProfiling } from '../pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../pages/student/missions/profiling/missionReviewScope.js';
import { getQualityEvidence } from '../pages/student/missions/profiling/missionReviewEvidence.js';
import {
  getPreprocessingSourceId,
  replayPreprocessing,
} from '../pages/student/missions/preprocessing/missionPreprocessing.js';
import { getMissionLinkageReferences } from '../pages/student/missions/linkage/missionLinkageReferences.js';
import { getLinkageDatasetReadiness } from '../pages/student/missions/linkage/missionLinkage.js';
import { getLinkageSourceSignature } from '../pages/student/missions/linkage/missionLinkageState.js';
import {
  createLinkageConfig,
  runMissionLinkage,
} from '../pages/student/missions/linkage/missionLinkageEngine.js';
import { createStudentLinkageDataset } from '../pages/student/missions/dataset/studentGeneratedDatasets.js';
import { runMissionNoCodeAnalysis } from '../pages/student/missions/analysis/missionNoCodeAnalysis.js';
import { getAnalysisTargets } from '../pages/student/missions/analysis/missionAnalysis.js';
import { createAnalysisSourceSnapshot } from '../pages/student/missions/analysis/missionAnalysisState.js';

export const practiceWorkSeed = 'practice-work-examples-v1';
const savedAt = '2026-12-11T05:00:00Z';
const stages = [
  'profiling',
  'governance',
  'preprocessing',
  'linkage',
  'analysis',
  'visualization',
  'submission',
];

function makeSnapshot(data, assignment, mission, files) {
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
    allowedUses: ['internalAnalysis', 'aggregateAnalysis', 'aggregateLinkage'],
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
    const readiness = getLinkageDatasetReadiness(dataset, studentId, mission.id, missionState);
    const inputs = [
      {
        ...processed,
        id: dataset.id,
        name: dataset.name,
        versionId: version.id,
        fingerprint: readiness.fingerprint,
        classifications,
        dataUnit: 'aggregate',
      },
    ];
    const reference = getMissionLinkageReferences(mission.id)[0];
    if (reference) {
      const refVersion = reference.versions[0];
      inputs.push({
        ...replayPreprocessing(refVersion.columns, refVersion.tableData),
        id: reference.id,
        name: reference.name,
        versionId: refVersion.id,
        fingerprint: getLinkageDatasetReadiness(reference, studentId, mission.id, missionState)
          .fingerprint,
        classifications: reference.classifications,
        dataUnit: 'aggregate',
      });
    }
    const config = createLinkageConfig(inputs);
    for (const input of inputs) {
      const metric = input.columns.find(
        column =>
          ['integer', 'real'].includes(input.types[column]) && !/연도|년도|year/iu.test(column)
      );
      config.aggregations[input.id] = [
        {
          id: `${input.id}:metric`,
          column: metric ?? '__rows__',
          fn: metric ? 'avg' : 'count',
          alias: `${input.name.replace(/\s*\(.*\)$/u, '')} ${metric ? '평균' : '건수'}`,
        },
      ];
    }
    const sourceId = getLinkageSourceSignature(inputs);
    const linkage = {
      id: `${prefix}:linkage`,
      status: 'success',
      config,
      sourceId,
      result: runMissionLinkage(inputs, config),
      sources: inputs.map(input => ({
        id: input.id,
        name: input.name,
        versionId: input.versionId,
        fingerprint: input.fingerprint,
      })),
      createdAt: savedAt,
    };
    missionState.linkageSelections = {
      [studentId]: {
        [mission.id]: Object.fromEntries(inputs.map(input => [input.id, input.fingerprint])),
      },
    };
    missionState.linkageRuns = { [key]: [linkage] };
    missionState.linkageWorkspaces = {
      [key]: {
        sourceId,
        config,
        activeRunId: linkage.id,
        latestRunId: linkage.id,
        ...(completed >= 4 ? { confirmedRunId: linkage.id, confirmedAt: savedAt } : {}),
        editing: false,
      },
    };
    if (completed >= 4) {
      const generated = createStudentLinkageDataset(studentId, mission, linkage);
      generated.createdAt = savedAt;
      generated.versions[0].createdAt = savedAt;
      missionState.studentDatasets = { [studentId]: { [generated.id]: generated } };
      const targetData = getAnalysisTargets(mission, [], linkage, [generated])[0];
      const fingerprint = targetData.fingerprint;
      const result = runMissionNoCodeAnalysis(targetData, {
        type: 'query',
        columns: linkage.result.columns,
      });
      const analysis = {
        id: `${prefix}:analysis`,
        resultName: '지역별 생활 지표 비교',
        status: 'success',
        method: 'basic',
        analysisType: 'query',
        targetId: targetData.id,
        targetName: generated.name,
        columns: linkage.result.columns,
        filters: [],
        groupBy: [],
        aggregations: [],
        dimension: '',
        fingerprint,
        sourceSnapshot: createAnalysisSourceSnapshot(targetData, [generated]),
        result,
        createdAt: savedAt,
        ...(completed >= 5 ? { completedAt: savedAt } : {}),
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
        ...(completed >= 5
          ? { completions: { [key]: { runId: analysis.id, completedAt: savedAt } } }
          : {}),
      };
      if (completed >= 5) {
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
          ...(completed >= 6 ? { saved: { [key]: savedDashboard } } : {}),
        };
        if (completed >= 6) {
          const report = {
            interpretation: `${dataset.name}의 지역별 평균 지표를 생활환경 참고 지표와 비교했습니다. 지역마다 지표의 규모와 분포에 차이가 있으며, 단순 순위보다 기준연도와 집계 범위를 함께 살펴볼 필요가 있습니다.`,
            implications:
              '상대적으로 지표가 낮은 지역을 우선 점검하고, 인구 규모와 시설 접근성을 함께 고려한 지원 방안을 검토합니다. 집계 자료만으로 개인이나 개별 시설의 특성을 판단하지 않습니다.',
          };
          work.submissionState =
            completed >= 7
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
  return {
    source: practiceWorkSeed,
    studentId,
    missionId: mission.id,
    savedAt,
    step: stages[Math.min(completed, stages.length - 1)],
    progress: {
      ...progress,
      hasSubmission: completed >= 7,
      ...(completed >= 7 ? { submittedAt: savedAt } : {}),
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
