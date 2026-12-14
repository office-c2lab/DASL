import { runOutlierAnalysis } from '../src/pages/student/missions/analysis/missionOutlierAnalysis.js';
import { applyAnalysisFilters } from '../src/pages/student/missions/analysis/missionAnalysisConditions.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRegionalColumnError,
  getRegionalColumnOptions,
  addRegionalGaps,
} from '../src/pages/student/missions/analysis/missionRegionalAnalysis.js';
import {
  analysisWorkspaceMatchesRun,
  createAnalysisSourceSnapshot,
  getAnalysisRunReadiness,
  getMissionAnalysisCompletion,
  normalizeAnalysisWorkspace,
} from '../src/pages/student/missions/analysis/missionAnalysisState.js';

test('removed outlier types reset to basic aggregation without reusing the previous completion', () => {
  for (const method of ['iqr', 'zscore', 'range']) {
    const workspace = {
      analysisType: 'outlier',
      columns: ['값'],
      selection: { id: 'data', fingerprint: 'current' },
      outlierSettings: { method, threshold: 3, lower: 0, upper: 10 },
      activeRunId: 'previous',
      viewedRunId: 'previous',
    };
    const normalized = normalizeAnalysisWorkspace(workspace);
    assert.equal(normalized.outlierSettings, undefined);
    assert.equal(normalized.analysisType, 'basic');
    assert.deepEqual(normalized.columns, []);
    assert.equal(normalized.activeRunId, null);
    assert.equal(normalized.viewedRunId, null);
    assert.equal(normalized.tab, 'settings');
    assert.equal(
      analysisWorkspaceMatchesRun(workspace, {
        targetId: 'data',
        fingerprint: 'current',
        analysisType: 'outlier',
        columns: ['값'],
        outlierSettings: workspace.outlierSettings,
      }),
      false
    );
  }
});

test('retired SQL workspaces reopen in visual analysis settings while preserving target selection', () => {
  const original = {
    analysisMethod: 'sql',
    sql: 'SELECT * FROM analysis_data',
    selection: { id: 'preprocessed:population', fingerprint: 'version-1' },
    activeRunId: 'old-run',
    viewedRunId: 'old-run',
    columns: ['값'],
    tab: 'result',
  };
  const workspace = normalizeAnalysisWorkspace(original);
  assert.equal(workspace.analysisMethod, 'basic');
  assert.equal(workspace.analysisType, 'basic');
  assert.equal(workspace.sql, undefined);
  assert.equal(workspace.tab, 'settings');
  assert.equal(workspace.activeRunId, null);
  assert.equal(workspace.viewedRunId, null);
  assert.deepEqual(workspace.selection, original.selection);
  assert.deepEqual(workspace.columns, []);
  assert.equal(original.analysisMethod, 'sql');
  assert.equal(
    analysisWorkspaceMatchesRun(original, {
      method: 'sql',
      targetId: original.selection.id,
      fingerprint: original.selection.fingerprint,
      sql: original.sql,
    }),
    false
  );
  const visual = { ...workspace, columns: ['값'], aggregations: [{ column: '값', fn: 'avg' }] };
  assert.deepEqual(normalizeAnalysisWorkspace(visual), visual);
});

test('retired cross analysis settings reopen as basic aggregation and cannot complete an old run', () => {
  const old = {
    analysisMethod: 'basic',
    analysisType: 'correlation',
    selection: { id: 'preprocessed:population', fingerprint: 'current' },
    columns: ['지표 A', '지표 B'],
    activeRunId: 'cross',
  };
  const restored = normalizeAnalysisWorkspace(old);
  assert.equal(restored.analysisType, 'basic');
  assert.equal(restored.activeRunId, null);
  assert.deepEqual(restored.columns, []);
  assert.deepEqual(restored.selection, old.selection);
  assert.equal(
    analysisWorkspaceMatchesRun(old, {
      targetId: old.selection.id,
      fingerprint: old.selection.fingerprint,
      method: 'basic',
      analysisType: 'correlation',
      columns: old.columns,
    }),
    false
  );
});
import {
  createPreprocessingTable,
  replayPreprocessing,
  getPreprocessingSourceId,
} from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { runMissionNoCodeAnalysis } from '../src/pages/student/missions/analysis/missionNoCodeAnalysis.js';
import {
  runMissionProfiling,
  getMissionDatasetKey,
} from '../src/pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/profiling/missionReviewScope.js';
import { getAnalysisDatasetReadiness } from '../src/pages/student/missions/analysis/analysisDatasetReadiness.js';
import { getMissionPracticeState } from '../src/pages/student/missions/shared/missionProgress.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentAnalysisStore } = await import('../src/stores/useStudentAnalysisStore.js');
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const analysis = () => useStudentAnalysisStore.getState();
const missionState = () => useStudentMissionStore.getState();
const metric = { id: 'sum', column: '값', fn: 'sum', name: '합계' };
const mission = { id: 'public-facilities', title: '분석', status: 'inProgress' };
const columns = ['지역', '값'];
const rows = [
  ['A', 10],
  ['A', 20],
  ['B', 30],
  ['B', 40],
];
const dataset = {
  id: 'population',
  active: true,
  name: '분석 데이터',
  currentVersionId: 'v1',
  versions: [
    {
      id: 'v1',
      version: '3.0',
      number: 3,
      fileAssetId: 'file-v1',
      fileName: 'source.csv',
      columns,
      rowCount: rows.length,
    },
  ],
};
function setup(student) {
  const key = getMissionDatasetKey(student, mission.id, dataset.id);
  const run = {
    ...runMissionProfiling(dataset, columns, ['missing'], [columns, ...rows]),
    id: `${student}-profiling`,
  };
  missionState().selectDataset(student, mission.id, dataset.id);
  missionState().saveProfilingRun(key, run);
  missionState().addQualityIssue(key, {
    id: `${student}-quality`,
    runId: run.id,
    versionId: 'v1',
    ...getAnalysisReviewTarget(run),
    judgment: 'none',
    notes: '검토',
  });
  assert.equal(missionState().completeProfilingReview(key, run.id), true);
  const source = { versionId: 'v1', fileAssetId: 'file-v1', columns };
  columns.forEach(column =>
    missionState().saveGovernanceClassification(key, { ...source, column, value: 'general' })
  );
  missionState().saveGovernanceDecision(key, {
    ...source,
    decision: {
      sensitivity: 'public',
      allowedUses: ['aggregateAnalysis'],
      rationale: '공개 집계 데이터',
    },
  });
  assert.equal(missionState().completeGovernanceReview(key, source), true);
  missionState().savePreprocessingSession(key, {
    sourceId: getPreprocessingSourceId(dataset, key, missionState()),
    operations: [],
    completed: true,
  });
  const fingerprint = getAnalysisDatasetReadiness(
    dataset,
    student,
    mission.id,
    missionState()
  ).fingerprint;
  const target = {
    id: 'preprocessed:population',
    datasetId: 'population',
    kind: 'preprocessed',
    name: dataset.name,
    fingerprint,
    source: {
      ...createPreprocessingTable(columns, rows),
      id: dataset.id,
      versionId: 'v1',
      fileAssetId: 'file-v1',
      preprocessingOperations: [],
    },
  };
  return { key, target, analysisKey: JSON.stringify([student, mission.id]) };
}

test('regional criteria admit geographic names/codes and reject measures, dates and restricted columns', () => {
  const source = {
    ...createPreprocessingTable(
      ['지역', '지역코드', '날짜', '인구', '시설명'],
      [['A', 10, '2025-01-01', 100, '시설A']]
    ),
    roles: { 인구: 'dimension' },
  };
  assert.equal(getRegionalColumnError(source, '지역'), '');
  assert.equal(getRegionalColumnError(source, '지역코드'), '');
  for (const column of ['날짜', '인구', '시설명'])
    assert.ok(getRegionalColumnError(source, column));
  assert.equal(
    getRegionalColumnOptions({ source }).find(item => item.value === '인구').disabled,
    true
  );
  assert.equal(
    getRegionalColumnError({ ...source, classifications: { 지역: 'sensitive' } }, '지역'),
    ''
  );
});

test('regional gaps use full regional means, report range and keep suppression/zero references safe', () => {
  const result = addRegionalGaps({
    columns: ['지역', '합계'],
    rows: [
      ['A', 30],
      ['B', 70],
    ],
  });
  assert.deepEqual(result.rows, [
    ['A', 30, -20, -40],
    ['B', 70, 20, 40],
  ]);
  assert.equal(result.regionalGaps.metrics[0].absoluteGap, 40);
  const zero = addRegionalGaps({
    columns: ['지역', '합계'],
    rows: [
      ['A', -10],
      ['B', 10],
    ],
  });
  assert.deepEqual(zero.rows, [
    ['A', -10, -10, null],
    ['B', 10, 10, null],
  ]);
  const protectedResult = addRegionalGaps({
    columns: ['지역', '합계'],
    rows: [
      ['A', 10],
      ['B', '표시 제한'],
    ],
  });
  assert.deepEqual(protectedResult.rows[1], ['B', '표시 제한', '표시 제한', '표시 제한']);
  assert.equal(protectedResult.regionalGaps.metrics[0].comparedRegions, 1);
  const input = {
    kind: 'preprocessed',
    source: createPreprocessingTable(
      columns,
      Array.from({ length: 1001 }, (_, i) => [`지역${i}`, i])
    ),
  };
  const full = runMissionNoCodeAnalysis(input, {
    type: 'regional',
    dimension: '지역',
    aggregations: [metric],
  });
  assert.equal(full.rows.length, 1000);
  assert.equal(full.truncated, true);
  assert.ok(Math.abs(full.regionalGaps.metrics[0].mean - 500) < 1e-9);
  assert.equal(full.regionalGaps.metrics[0].absoluteGap, 1000);
});

test('outlier row numbers identify input rows before common filters and original rows before preprocessing', () => {
  const source = replayPreprocessing(
    ['값'],
    [[1], [10], [20], [30], [31], [32], [33], [100]],
    [{ kind: 'filter', column: '값', operator: 'gte', value: 20 }]
  );
  const before = structuredClone(source);
  const filtered = applyAnalysisFilters(
    {
      kind: 'linked',
      source: { ...source, analysisRowNumbers: source.rows.map((_, index) => index + 1) },
    },
    [{ column: '값', operator: 'gt', value: 20 }]
  );
  const result = runOutlierAnalysis(filtered.source, '값');
  assert.deepEqual(result.columns.slice(0, 2), ['분석 대상 행', '원본 데이터 행']);
  assert.deepEqual(result.rows, [[6, 8, 100, 28, 36]]);
  assert.deepEqual(
    result.chart.points.map(point => point.label),
    ['2', '3', '4', '5', '6']
  );
  assert.deepEqual(source, before);
});

test('source snapshots retain the actual loaded version and independent preprocessing/lineage metadata', () => {
  const { target } = setup('snapshot');
  const current = {
    ...dataset,
    currentVersionId: 'v2',
    versions: [
      ...dataset.versions,
      { ...dataset.versions[0], id: 'v2', version: '4.0', fileAssetId: 'file-v2' },
    ],
  };
  const snapshot = createAnalysisSourceSnapshot(target, [current]);
  assert.equal(snapshot.versionId, 'v1');
  assert.equal(snapshot.versionLabel, '3.0');
  assert.equal(snapshot.fileAssetId, 'file-v1');
  target.source.preprocessingOperations.push({ kind: 'role', column: '값' });
  assert.deepEqual(snapshot.preprocessingOperations, []);
});

test('completion is distinct from execution, persists, updates mission progress and invalidates when conditions/data change', async () => {
  const student = 'completion',
    { key, target, analysisKey } = setup(student);
  const workspace = {
    selection: { id: target.id, fingerprint: target.fingerprint },
    analysisMethod: 'basic',
    analysisType: 'basic',
    columns: [],
    filters: [],
    aggregations: [metric],
    groupBy: '지역',
    dimension: '',
  };
  analysis().updateWorkspace(analysisKey, workspace);
  const run = {
    id: 'run1',
    targetId: target.id,
    targetName: target.name,
    fingerprint: target.fingerprint,
    method: 'basic',
    analysisType: 'basic',
    columns: [],
    filters: [],
    aggregations: [metric],
    groupBy: '지역',
    dimension: '',
    status: 'success',
    sourceSnapshot: createAnalysisSourceSnapshot(target, [dataset]),
    result: runMissionNoCodeAnalysis(target, {
      type: 'basic',
      groupBy: '지역',
      aggregations: [metric],
    }),
  };
  analysis().saveRun(analysisKey, run);
  const confirmed = () =>
    getMissionAnalysisCompletion([dataset], student, mission.id, missionState(), analysis());
  assert.equal(confirmed(), null);
  assert.equal(analysis().completeRun(analysisKey, run.id), true);
  assert.equal(confirmed().id, run.id);
  missionState().selectDataset(student, mission.id, 'another-dataset');
  assert.equal(confirmed(), null);
  missionState().selectDataset(student, mission.id, dataset.id);
  assert.equal(confirmed().id, run.id);
  await useStudentAnalysisStore.persist.rehydrate();
  assert.equal(confirmed().id, run.id);
  const progress = getMissionPracticeState(mission, student, [dataset], missionState(), analysis());
  assert.equal(progress.completedSteps, 4);
  assert.equal(progress.resumeDestination, 'visualization');
  analysis().updateWorkspace(analysisKey, { viewedRunId: 'some-old-result', tab: 'result' });
  assert.equal(confirmed().id, run.id);
  analysis().updateWorkspace(analysisKey, { aggregations: [{ ...metric, fn: 'avg' }] });
  assert.equal(confirmed(), null);
  assert.equal(analysis().completeRun(analysisKey, run.id), false);
  analysis().updateWorkspace(analysisKey, workspace);
  assert.equal(confirmed().id, run.id);
  missionState().beginPreprocessingEdit(
    key,
    getPreprocessingSourceId(dataset, key, missionState())
  );
  assert.equal(confirmed(), null);
  missionState().cancelPreprocessingEdit(key);
  assert.equal(confirmed().id, run.id);
  assert.equal(
    getMissionAnalysisCompletion(
      [{ ...dataset, active: false }],
      student,
      mission.id,
      missionState(),
      analysis()
    ),
    null
  );
  assert.equal(
    getMissionAnalysisCompletion(
      [dataset],
      'other-student',
      mission.id,
      missionState(),
      analysis()
    ),
    null
  );
});

test('completion rejects failed, empty, text-only, versionless and mismatched results but accepts no-candidate outlier searches', () => {
  const { target } = setup('readiness');
  const base = {
    status: 'success',
    fingerprint: target.fingerprint,
    sourceSnapshot: createAnalysisSourceSnapshot(target, [dataset]),
    result: { columns: ['값'], rows: [[0]] },
  };
  assert.equal(getAnalysisRunReadiness(base).allowed, true);
  for (const run of [
    { ...base, status: 'error' },
    { ...base, result: { columns: ['값'], rows: [] } },
    { ...base, result: { columns: ['값'], rows: [['문자']] } },
    { ...base, sourceSnapshot: undefined },
  ])
    assert.equal(getAnalysisRunReadiness(run).allowed, false);
  assert.equal(
    getAnalysisRunReadiness({
      ...base,
      analysisType: 'outlier',
      result: { columns: ['값'], rows: [], validCount: 10 },
    }).allowed,
    true
  );
  assert.equal(
    analysisWorkspaceMatchesRun(
      { selection: { id: 'x', fingerprint: 'old' } },
      { targetId: 'x', fingerprint: 'new' }
    ),
    false
  );
});

test('removed additional groups reset trend and regional workspaces without changing saved selections', () => {
  for (const analysisType of ['trend', 'regional']) {
    const original = {
      analysisType,
      dimension: '기준',
      groupBy: ['구분'],
      selection: { id: 'dataset', fingerprint: 'source' },
      activeRunId: 'old-run',
      viewedRunId: 'old-run',
      tab: 'result',
    };
    const result = normalizeAnalysisWorkspace(original);
    assert.deepEqual(result.groupBy, []);
    assert.equal(result.dimension, analysisType === 'regional' ? '' : '기준');
    assert.deepEqual(result.selection, original.selection);
    assert.equal(result.activeRunId, null);
    assert.equal(result.viewedRunId, null);
    assert.equal(result.tab, 'settings');
    assert.deepEqual(original.groupBy, ['구분']);
    assert.equal(
      analysisWorkspaceMatchesRun(original, {
        targetId: 'dataset',
        fingerprint: 'source',
        analysisType,
        dimension: '기준',
        groupBy: ['구분'],
      }),
      false
    );
  }
});
