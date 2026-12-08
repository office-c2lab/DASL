import { getPreprocessingSourceId } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/profiling/missionReviewScope.js';
import { getReviewMode } from '../src/components/review/reviewUiState.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getGovernanceSummary,
  getCurrentGovernanceReview,
  getGovernanceAccess,
  getGovernanceReadiness,
  governanceUsageOptions,
  getGovernanceUsageRule,
  normalizeGovernanceDecision,
  normalizeGovernanceReview,
  getRegisteredGovernanceReview,
  hasPendingGovernanceDecision,
} from '../src/pages/student/missions/governance/missionGovernance.js';
import {
  getDatasetProgress,
  getMissionPracticeState,
} from '../src/pages/student/missions/shared/missionProgress.js';
import {
  getMissionDatasetKey,
  runMissionProfiling,
} from '../src/pages/student/missions/profiling/missionProfiling.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const store = () => useStudentMissionStore.getState();
const columns = ['시설명', '지역', '이용건수'];
const source = { versionId: 'v1', fileAssetId: 'file1', columns };
const dataset = {
  id: 'facilities',
  currentVersionId: 'v1',
  versions: [{ id: 'v1', fileAssetId: 'file1', columns, rowCount: 2 }],
};
const classify = (key, column, value, override = {}) =>
  store().saveGovernanceClassification(key, { ...source, column, value, ...override });

const validDecision = {
  sensitivity: 'restricted',
  allowedUses: ['internalAnalysis', 'aggregateAnalysis', 'aggregateLinkage'],
  rationale: '원본 데이터 반출을 제한하고 집계 단위 분석에 활용합니다.',
};
const decide = (key, decision = validDecision, override = {}) =>
  store().saveGovernanceDecision(key, { ...source, decision, ...override });

test('classification starts empty and summaries count valid choices for current columns only', () => {
  assert.deepEqual(getGovernanceSummary(columns).counts, {
    identifier: 0,
    quasiIdentifier: 0,
    sensitive: 0,
    general: 0,
  });
  assert.equal(getGovernanceSummary(columns).classified, 0);
  const summary = getGovernanceSummary(columns, {
    시설명: 'identifier',
    지역: 'quasiIdentifier',
    이용건수: 'general',
    이전컬럼: 'sensitive',
  });
  assert.equal(summary.classified, 3);
  assert.equal(summary.counts.sensitive, 0);
  assert.equal(summary.complete, true);
  assert.equal(getGovernanceSummary([], {}).complete, false);
});

test('classification is stored per target and incomplete classifications cannot be completed', () => {
  const key = 'governance-partial';
  assert.equal(classify(key, '시설명', 'general'), true);
  assert.equal(store().completeGovernanceReview(key, source), false);
  assert.equal(classify(key, '없는컬럼', 'general'), false);
  assert.equal(classify(key, '지역', 'unknown'), false);
  assert.equal(classify(key, '지역', 'quasiIdentifier'), true);
  assert.equal(classify(key, '이용건수', 'sensitive'), true);
  assert.equal(store().completeGovernanceReview(key, source), false);
  decide(key);
  assert.equal(store().completeGovernanceReview(key, source), true);
  assert.equal(store().governanceReviews[key].v1.completed, true);
  classify(key, '시설명', 'general');
  assert.equal(store().governanceReviews[key].v1.completed, true);
  classify(key, '지역', 'general');
  assert.equal(store().governanceReviews[key].v1.completed, false);
  classify(key, '시설명', '');
  assert.equal(
    getGovernanceSummary(columns, store().governanceReviews[key].v1.classifications).classified,
    2
  );
  assert.equal(store().completeGovernanceReview(key, source), false);
});

test('new source versions do not reuse classifications and previous versions remain available', () => {
  const key = 'governance-versioned';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  store().completeGovernanceReview(key, source);
  const saved = store().governanceReviews[key];
  assert.equal(getCurrentGovernanceReview(dataset, saved).completed, true);
  assert.equal(
    getCurrentGovernanceReview(
      {
        ...dataset,
        currentVersionId: 'v2',
        versions: [{ ...dataset.versions[0], id: 'v2', fileAssetId: 'file2' }],
      },
      saved
    ),
    null
  );
  classify(key, '시설명', 'identifier', { versionId: 'v2', fileAssetId: 'file2' });
  assert.equal(store().governanceReviews[key].v1.classifications.시설명, 'general');
  assert.equal(store().governanceReviews[key].v2.classifications.시설명, 'identifier');
  assert.equal(getCurrentGovernanceReview(dataset, store().governanceReviews[key]).completed, true);
});

test('classification completion rejects mismatched originals and column layouts', () => {
  const key = 'governance-source';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  assert.equal(store().completeGovernanceReview(key, { ...source, fileAssetId: 'other' }), false);
  assert.equal(store().completeGovernanceReview(key, { ...source, columns: ['시설명'] }), false);
  assert.equal(
    getCurrentGovernanceReview(
      { ...dataset, versions: [{ ...dataset.versions[0], fileAssetId: 'other' }] },
      store().governanceReviews[key]
    ),
    null
  );
  classify(key, '시설명', 'identifier', { fileAssetId: 'other' });
  assert.deepEqual(store().governanceReviews[key].v1.classifications, { 시설명: 'identifier' });
});

test('classification state is isolated by student, mission and dataset', () => {
  const first = getMissionDatasetKey('student1', 'mission1', 'dataset1');
  const second = getMissionDatasetKey('student2', 'mission1', 'dataset1');
  classify(first, '시설명', 'identifier');
  classify(second, '시설명', 'general');
  assert.equal(store().governanceReviews[first].v1.classifications.시설명, 'identifier');
  assert.equal(store().governanceReviews[second].v1.classifications.시설명, 'general');
  assert.equal(
    store().governanceReviews[getMissionDatasetKey('student1', 'mission2', 'dataset1')],
    undefined
  );
});

test('dataset progress reaches two stages only after profiling and governance are completed', () => {
  const key = getMissionDatasetKey('progress-student', 'mission', dataset.id);
  const result = {
    id: 'profile-progress',
    ...runMissionProfiling(
      dataset,
      columns,
      ['missing'],
      [columns, ['A', '춘천', 1], ['B', '서울', 2]]
    ),
  };
  store().saveProfilingRun(key, result);
  store().addQualityIssue(key, {
    id: 'quality-progress',
    runId: result.id,
    versionId: result.versionId,
    ...getAnalysisReviewTarget(result),
    judgment: 'none',
    notes: '결측값이 없습니다.',
  });
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  store().completeGovernanceReview(key, source);
  assert.equal(
    getDatasetProgress(dataset, 'progress-student', 'mission', store()).completedSteps,
    0
  );
  store().selectDataset('progress-student', 'mission', dataset.id);
  const mission = { id: 'mission', status: 'notStarted' };
  const practiceState = () =>
    getMissionPracticeState(mission, 'progress-student', [dataset], store());
  assert.equal(practiceState().resumeDestination, 'profiling');
  store().completeProfilingReview(key, result.id);
  assert.equal(practiceState().resumeDestination, 'preprocessing');
  assert.equal(practiceState().status, 'inProgress');
  assert.equal(practiceState().completedSteps, 2);
  assert.equal(
    getDatasetProgress(dataset, 'progress-student', 'mission', store()).completedSteps,
    2
  );
  const progress = (state = store(), currentDataset = dataset) =>
    getDatasetProgress(currentDataset, 'progress-student', 'mission', state).completedSteps;
  const state = store();
  const preprocessed = {
    ...state,
    preprocessingSessions: {
      [key]: {
        sourceId: getPreprocessingSourceId(dataset, key, state),
        operations: [],
        completed: true,
      },
    },
  };
  assert.equal(progress(preprocessed), 3);
  assert.equal(
    progress({ ...preprocessed, profilingReviews: { ...state.profilingReviews, [key]: null } }),
    0
  );
  assert.equal(
    progress({
      ...preprocessed,
      preprocessingSessions: {
        [key]: { ...preprocessed.preprocessingSessions[key], sourceId: 'old-source' },
      },
    }),
    2
  );
  // Condition changes and unsaved work must be reflected in the card too.
  assert.equal(
    progress({
      ...state,
      profilingDrafts: { [key]: { columns: ['시설명'], checks: ['missing'] } },
    }),
    0
  );
  assert.equal(
    progress({
      ...state,
      qualityReviewDrafts: {
        [key]: {
          runId: result.id,
          ...getAnalysisReviewTarget(result),
          judgment: 'none',
          notes: '작성 중',
        },
      },
    }),
    0
  );
  assert.equal(progress({ ...state, profilingReviews: { [key]: { runId: 'previous-run' } } }), 0);
  assert.equal(
    progress(state, {
      ...dataset,
      versions: [{ ...dataset.versions[0], fileAssetId: 'changed-file' }],
    }),
    0
  );
  assert.equal(
    progress({
      ...state,
      qualityIssues: {
        [key]: [
          {
            ...state.qualityIssues[key][0],
            column: '시설명',
            type: 'missing',
            evidence: undefined,
          },
        ],
      },
    }),
    0
  );

  assert.equal(store().beginGovernanceReviewEdit(key, source), true);
  assert.equal(progress(), 1);
  store().cancelGovernanceReviewEdit(key, source);
  assert.equal(progress(), 2);

  assert.equal(store().beginQualityIssueEdit(key, 'quality-progress'), true);
  assert.equal(progress(), 0);
  store().cancelQualityIssueEdit(key);
  assert.equal(store().completeProfilingReview(key, result.id), true);
  assert.equal(progress(), 2);

  const identical = { ...result, id: 'profile-progress-rerun' };
  store().saveProfilingRun(key, identical);
  assert.equal(progress(), 2);
  const changed = {
    ...identical,
    id: 'profile-progress-changed',
    profiles: identical.profiles.map((profile, index) =>
      index === 0 ? { ...profile, missing: 1 } : profile
    ),
  };
  store().saveProfilingRun(key, changed);
  assert.equal(progress(), 0);
  // Restore the registered evidence before testing incomplete governance.
  store().saveProfilingRun(key, result);
  store().beginQualityIssueEdit(key, 'quality-progress');
  store().updateQualityIssue(key, 'quality-progress', {
    ...getAnalysisReviewTarget(result),
    notes: '종합 품질 평가',
    judgment: 'none',
  });
  store().cancelQualityIssueEdit(key);
  store().completeProfilingReview(key, result.id);
  classify(key, '시설명', '');
  assert.equal(
    getDatasetProgress(dataset, 'progress-student', 'mission', store()).completedSteps,
    1
  );
});

test('governance access requires completed whole-analysis quality assessment', () => {
  const key = 'governance-access';
  const result = {
    id: 'access-run',
    ...runMissionProfiling(
      dataset,
      columns,
      ['missing'],
      [columns, ['A', '춘천', 1], ['B', '서울', 2]]
    ),
  };
  store().saveProfilingRun(key, result);
  const access = () =>
    getGovernanceAccess({
      dataset,
      result: store().profilingRuns[key],
      conditions: store().profilingDrafts[key],
      issues: store().qualityIssues[key],
      completed: store().profilingReviews[key],
      activeDraft: store().qualityReviewDrafts[key],
      draftBank: store().qualityReviewDraftBank[key],
    });
  assert.equal(access().allowed, false);
  store().saveQualityReviewDraft(key, {
    runId: result.id,
    column: '시설명',
    type: 'missing',
    notes: '작성중',
    judgment: 'none',
  });
  assert.equal(access().allowed, false);
  store().addQualityIssue(key, {
    id: 'access-issue',
    runId: result.id,
    versionId: result.versionId,
    column: '시설명',
    type: 'missing',
    judgment: 'none',
    notes: '결측값이 없습니다.',
  });
  // UI clears the submitted draft before confirming assessment completion.
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '',
    judgment: '',
    evidence: null,
  });
  assert.equal(store().profilingReviews[key], null);
  assert.equal(access().allowed, false);
  assert.equal(store().completeProfilingReview(key, result.id), true);
  assert.equal(access().allowed, false); // 개별 판단 완료만으로는 종합 평가를 대체할 수 없다.
  store().addQualityIssue(key, {
    id: 'access-overall',
    runId: result.id,
    versionId: result.versionId,
    ...getAnalysisReviewTarget(result),
    judgment: 'none',
    notes: '현재 분석 범위의 종합 품질 평가',
  });
  assert.equal(access().allowed, false);
  assert.equal(store().completeProfilingReview(key, result.id), true);
  assert.equal(access().allowed, true);
  assert.equal(store().beginQualityIssueEdit(key, 'access-overall'), true);
  assert.equal(access().allowed, false);
  store().cancelQualityIssueEdit(key);
  store().completeProfilingReview(key, result.id);
  assert.equal(access().allowed, true);
  store().removeQualityIssue(key, 'access-overall');
  store().removeQualityIssue(key, 'access-issue');
  assert.equal(access().allowed, false);
});

test('governance access rejects stale, superseded, mismatched and previous-source review evidence', () => {
  const result = {
    id: 'access-conditions',
    ...runMissionProfiling(
      dataset,
      columns,
      ['missing'],
      [columns, ['A', '춘천', 1], ['B', '서울', 2]]
    ),
  };
  const issue = {
    id: 'current',
    runId: result.id,
    versionId: result.versionId,
    ...getAnalysisReviewTarget(result),
    judgment: 'none',
    notes: '결측값 확인',
  };
  const check = overrides =>
    getGovernanceAccess({
      dataset,
      result,
      issues: [issue],
      completed: { runId: result.id },
      ...overrides,
    });
  assert.equal(check({}).allowed, true);
  assert.equal(check({ completed: null }).allowed, false);
  assert.equal(check({ completed: { runId: 'previous-run' } }).allowed, false);
  for (const changes of [
    { runId: 'old' },
    { versionId: 'old' },
    { reviewState: 'needsReview' },
    { reviewState: 'superseded' },
    { notes: '' },
  ])
    assert.equal(check({ issues: [{ ...issue, ...changes }] }).allowed, false);
  assert.equal(check({ result: { ...result, fileAssetId: 'other-original' } }).allowed, false);
  assert.equal(check({ conditions: { columns: ['시설명'], checks: ['missing'] } }).allowed, false);
  assert.equal(check({ dataset: null }).allowed, false);
  assert.equal(check({ result: null }).allowed, false);
});

test('decision drafts persist with classifications and cannot complete until every field is ready', () => {
  const key = 'decision-completion';
  assert.equal(decide(key, { sensitivity: '', allowedUses: [], rationale: '' }), true);
  assert.equal(store().completeGovernanceReview(key, source), false);
  columns.forEach(column => classify(key, column, 'general'));
  assert.deepEqual(store().governanceReviews[key].v1.decision, {
    sensitivity: '',
    allowedUses: [],
    rationale: '',
  });
  assert.match(getGovernanceReadiness(store().governanceReviews[key].v1).reason, /민감도/);
  decide(key, { ...validDecision, allowedUses: [], rationale: '' });
  assert.match(getGovernanceReadiness(store().governanceReviews[key].v1).reason, /활용 가능/);
  decide(key, { ...validDecision, rationale: '   ' });
  assert.equal(store().completeGovernanceReview(key, source), false);
  assert.match(getGovernanceReadiness(store().governanceReviews[key].v1).reason, /판단 근거/);
  decide(key);
  assert.equal(store().completeGovernanceReview(key, source), true);
  assert.equal(store().governanceReviews[key].v1.completed, true);
  decide(key);
  assert.equal(store().governanceReviews[key].v1.completed, true);
  decide(key, {
    ...validDecision,
    allowedUses: ['internalAnalysis'],
    rationale: '활용 범위를 수정합니다.',
  });
  assert.equal(store().governanceReviews[key].v1.completed, false);
  const persisted = JSON.parse(storage.get('dasl.studentMissionSelections'));
  assert.equal(
    persisted.state.governanceReviews[key].v1.decision.rationale,
    '활용 범위를 수정합니다.'
  );
});

test('decision input rejects unknown options and source changes never reuse old judgment text', () => {
  const key = 'decision-validation';
  assert.equal(decide(key, { ...validDecision, sensitivity: 'unknown' }), false);
  assert.equal(decide(key, { ...validDecision, allowedUses: ['unknown'] }), false);
  assert.equal(decide(key, { ...validDecision, rationale: 'a'.repeat(2001) }), false);
  decide(key);
  columns.forEach(column => classify(key, column, 'general'));
  classify(key, '시설명', 'identifier');
  assert.equal(store().governanceReviews[key].v1.decision.rationale, validDecision.rationale);
  classify(key, '시설명', 'identifier', { versionId: 'v2', fileAssetId: 'file2' });
  assert.equal(store().governanceReviews[key].v2.decision, undefined);
  assert.equal(store().governanceReviews[key].v1.decision.rationale, validDecision.rationale);
  decide(key, validDecision, { versionId: 'v2', fileAssetId: 'file2' });
  assert.deepEqual(store().governanceReviews[key].v2.classifications, { 시설명: 'identifier' });
});

test('old classification-only completion is not a completed governance judgment', () => {
  const legacy = {
    columns,
    classifications: Object.fromEntries(columns.map(column => [column, 'general'])),
    completed: true,
  };
  assert.equal(getGovernanceReadiness(legacy).canComplete, false);
});

test('sensitivity changes remove blocked choices while preserving every still-allowed selection', () => {
  const key = 'usage-policy-transition';
  const all = governanceUsageOptions.map(option => option.value);
  decide(key, { ...validDecision, sensitivity: 'public', allowedUses: all });
  columns.forEach(column => classify(key, column, 'general'));
  store().completeGovernanceReview(key, source);
  assert.equal(store().governanceReviews[key].v1.completed, true);
  decide(key, { ...store().governanceReviews[key].v1.decision, sensitivity: 'internal' });
  const internal = store().governanceReviews[key].v1;
  assert.deepEqual(internal.decision.allowedUses, [
    'internalAnalysis',
    'aggregateAnalysis',
    'aggregateLinkage',
    'resultSharing',
  ]);
  assert.equal(internal.decision.rationale, validDecision.rationale);
  assert.equal(internal.completed, false);
  decide(key, { ...internal.decision, sensitivity: 'restricted' });
  assert.deepEqual(
    store().governanceReviews[key].v1.decision.allowedUses,
    internal.decision.allowedUses
  );
  decide(key, { ...store().governanceReviews[key].v1.decision, sensitivity: 'public' });
  assert.deepEqual(
    store().governanceReviews[key].v1.decision.allowedUses,
    internal.decision.allowedUses
  );
  assert.equal(store().governanceReviews[key].v1.decision.allowedUses.includes('rawExport'), false);
  assert.equal(
    store().governanceReviews[key].v1.decision.allowedUses.includes('externalPublication'),
    false
  );
});

test('choosing a sensitivity never automatically selects permitted choices', () => {
  const key = 'usage-no-auto-selection';
  for (const sensitivity of ['public', 'internal', 'restricted', 'public']) {
    decide(key, { ...validDecision, sensitivity, allowedUses: [] });
    assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, []);
  }
  decide(key, { ...validDecision, sensitivity: 'public', allowedUses: ['aggregateAnalysis'] });
  decide(key, { ...store().governanceReviews[key].v1.decision, sensitivity: 'restricted' });
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, ['aggregateAnalysis']);
});

test('blocked choices remain unchecked after restrictions are lifted until selected again', () => {
  const key = 'usage-no-restoration';
  decide(key, {
    ...validDecision,
    sensitivity: 'public',
    allowedUses: ['externalPublication', 'rawExport'],
  });
  decide(key, { ...store().governanceReviews[key].v1.decision, sensitivity: 'restricted' });
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, []);
  decide(key, { ...store().governanceReviews[key].v1.decision, sensitivity: 'public' });
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, []);
  decide(key, { ...store().governanceReviews[key].v1.decision, allowedUses: ['rawExport'] });
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, ['rawExport']);
});

test('conditional choices provide guidance and remain selectable while blocked choices cannot be persisted', () => {
  const key = 'usage-conditional';
  for (const value of ['aggregateLinkage', 'resultSharing']) {
    const rule = getGovernanceUsageRule('restricted', value);
    assert.equal(rule.status, 'conditional');
    assert.ok(rule.message.length > 0);
  }
  assert.equal(getGovernanceUsageRule('internal', 'resultSharing').status, 'conditional');
  assert.equal(getGovernanceUsageRule('restricted', 'rawExport').status, 'blocked');
  assert.equal(getGovernanceUsageRule('', 'internalAnalysis').status, 'blocked');
  decide(key, {
    ...validDecision,
    allowedUses: ['aggregateLinkage', 'resultSharing', 'externalPublication', 'rawExport'],
  });
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, [
    'aggregateLinkage',
    'resultSharing',
  ]);
  assert.deepEqual(
    normalizeGovernanceDecision({
      ...validDecision,
      sensitivity: '',
      allowedUses: ['internalAnalysis'],
    }).allowedUses,
    []
  );
});

test('legacy prohibited selections are normalized without losing rationale or column classifications', () => {
  const review = {
    ...source,
    classifications: Object.fromEntries(columns.map(column => [column, 'general'])),
    decision: {
      ...validDecision,
      allowedUses: ['internalAnalysis', 'externalPublication', 'rawExport'],
    },
    completed: true,
  };
  assert.equal(getGovernanceReadiness(review).canComplete, false);
  const cleaned = normalizeGovernanceReview(review);
  assert.deepEqual(cleaned.decision.allowedUses, ['internalAnalysis']);
  assert.equal(cleaned.decision.rationale, validDecision.rationale);
  assert.deepEqual(cleaned.classifications, review.classifications);
  assert.equal(cleaned.completed, false);
  assert.equal(getGovernanceReadiness(cleaned).canComplete, true);
  assert.equal(normalizeGovernanceReview(cleaned), cleaned);
});

test('persisted version-two reviews migrate the usage policy without automatically adding choices', async () => {
  const key = 'usage-migration';
  const snapshot = JSON.parse(storage.get('dasl.studentMissionSelections'));
  snapshot.version = 2;
  snapshot.state.profilingDrafts['not-executed'] = { columns: ['시설명'], checks: ['missing'] };
  snapshot.state.governanceReviews[key] = {
    v1: {
      ...source,
      classifications: Object.fromEntries(columns.map(column => [column, 'general'])),
      decision: { ...validDecision, allowedUses: ['aggregateLinkage', 'rawExport'] },
      completed: true,
    },
  };
  storage.set('dasl.studentMissionSelections', JSON.stringify(snapshot));
  await useStudentMissionStore.persist.rehydrate();
  const migrated = store().governanceReviews[key].v1;
  assert.deepEqual(migrated.decision.allowedUses, ['aggregateLinkage']);
  assert.equal(migrated.decision.rationale, validDecision.rationale);
  assert.equal(migrated.completed, false);
  assert.equal(JSON.parse(storage.get('dasl.studentMissionSelections')).version, 3);
  assert.deepEqual(store().profilingDrafts['not-executed'], {
    columns: ['시설명'],
    checks: ['missing'],
  });
});

test('governance registration identifies missing prerequisites without relaxing store completion validation', () => {
  const key = 'registration-feedback';
  decide(key, { sensitivity: '', allowedUses: [], rationale: '' });
  assert.equal(getGovernanceReadiness(store().governanceReviews[key].v1).field, 'classifications');
  assert.equal(store().completeGovernanceReview(key, source), false);
  columns.forEach(column => classify(key, column, 'general'));
  assert.equal(getGovernanceReadiness(store().governanceReviews[key].v1).field, 'sensitivity');
  decide(key, { sensitivity: 'public', allowedUses: [], rationale: '' });
  assert.equal(getGovernanceReadiness(store().governanceReviews[key].v1).field, 'allowedUses');
  decide(key, { sensitivity: 'public', allowedUses: ['internalAnalysis'], rationale: '' });
  assert.equal(getGovernanceReadiness(store().governanceReviews[key].v1).field, 'rationale');
  assert.equal(store().completeGovernanceReview(key, source), false);
  decide(key, {
    sensitivity: 'public',
    allowedUses: ['internalAnalysis'],
    rationale: '필수 항목을 모두 확인했습니다.',
  });
  assert.equal(getGovernanceReadiness(store().governanceReviews[key].v1).canComplete, true);
  assert.equal(store().completeGovernanceReview(key, source), true);
});

test('registered governance opens in view mode and enters editing only through the edit action', () => {
  const key = 'shared-view-mode';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  store().completeGovernanceReview(key, source);
  const opened = store().governanceReviews[key].v1;
  assert.equal(
    getReviewMode({
      registered: Boolean(getRegisteredGovernanceReview(opened)),
      editing: opened.editing,
    }),
    'view'
  );
  assert.equal(opened.completed, true);
  assert.equal(store().beginGovernanceReviewEdit(key, source), true);
  const editing = store().governanceReviews[key].v1;
  assert.equal(
    getReviewMode({
      registered: Boolean(getRegisteredGovernanceReview(editing)),
      editing: editing.editing,
    }),
    'edit'
  );
  assert.equal(editing.completed, false);
  assert.deepEqual(editing.decision, validDecision);
  store().completeGovernanceReview(key, source);
  assert.equal(store().governanceReviews[key].v1.editing, false);
  assert.equal(store().governanceReviews[key].v1.completed, true);
});

test('cancel restores the registered decision including selections removed during sensitivity changes', () => {
  const key = 'shared-cancel';
  const original = {
    ...validDecision,
    sensitivity: 'public',
    allowedUses: governanceUsageOptions.map(option => option.value),
  };
  columns.forEach(column => classify(key, column, 'general'));
  decide(key, original);
  store().completeGovernanceReview(key, source);
  store().beginGovernanceReviewEdit(key, source);
  decide(key, {
    ...original,
    sensitivity: 'restricted',
    rationale: '아직 저장하지 않은 수정 내용',
  });
  assert.equal(store().governanceReviews[key].v1.decision.allowedUses.includes('rawExport'), false);
  assert.deepEqual(store().governanceReviews[key].v1.registered.decision, original);
  assert.equal(hasPendingGovernanceDecision(store().governanceReviews[key].v1), true);
  assert.equal(store().cancelGovernanceReviewEdit(key, source), true);
  const restored = store().governanceReviews[key].v1;
  assert.deepEqual(restored.decision, original);
  assert.equal(restored.completed, true);
  assert.equal(restored.editing, false);
  assert.equal(hasPendingGovernanceDecision(restored), false);
});

test('cancelling panel edits preserves new column classifications and requires reconfirmation of the changed basis', () => {
  const key = 'shared-cancel-basis';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  store().completeGovernanceReview(key, source);
  classify(key, '시설명', 'identifier');
  store().beginGovernanceReviewEdit(key, source);
  decide(key, { ...validDecision, rationale: '임시 수정 근거' });
  store().cancelGovernanceReviewEdit(key, source);
  const review = store().governanceReviews[key].v1;
  assert.equal(review.classifications.시설명, 'identifier');
  assert.equal(review.decision.rationale, validDecision.rationale);
  assert.equal(review.completed, false);
  assert.equal(review.editing, false);
  store().beginGovernanceReviewEdit(key, source);
  store().completeGovernanceReview(key, source);
  assert.equal(store().governanceReviews[key].v1.registered.classifications.시설명, 'identifier');
});

test('cancelling initial writing clears only the decision draft and retains column classifications', () => {
  const key = 'shared-new-cancel';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  assert.equal(store().beginGovernanceReviewEdit(key, source), false);
  assert.equal(store().cancelGovernanceReviewEdit(key, source), true);
  const review = store().governanceReviews[key].v1;
  assert.deepEqual(review.decision, { sensitivity: '', allowedUses: [], rationale: '' });
  assert.equal(getGovernanceSummary(columns, review.classifications).complete, true);
  assert.equal(getRegisteredGovernanceReview(review), null);
  assert.equal(review.completed, false);
});

test('edit and cancel actions reject another original file or version without altering saved results', () => {
  const key = 'shared-edit-source';
  columns.forEach(column => classify(key, column, 'general'));
  decide(key);
  store().completeGovernanceReview(key, source);
  const before = structuredClone(store().governanceReviews[key].v1);
  assert.equal(store().beginGovernanceReviewEdit(key, { ...source, fileAssetId: 'other' }), false);
  assert.equal(store().cancelGovernanceReviewEdit(key, { ...source, versionId: 'other' }), false);
  assert.deepEqual(store().governanceReviews[key].v1, before);
});

test('cancelling an old decision cannot reinstate completion for uses prohibited by the current policy', () => {
  const key = 'shared-policy-cancel';
  useStudentMissionStore.setState(state => ({
    governanceReviews: {
      ...state.governanceReviews,
      [key]: {
        v1: {
          ...source,
          classifications: Object.fromEntries(columns.map(column => [column, 'general'])),
          decision: { ...validDecision, allowedUses: ['internalAnalysis', 'rawExport'] },
          completed: true,
        },
      },
    },
  }));
  assert.equal(store().beginGovernanceReviewEdit(key, source), true);
  assert.equal(store().cancelGovernanceReviewEdit(key, source), true);
  assert.deepEqual(store().governanceReviews[key].v1.decision.allowedUses, ['internalAnalysis']);
  assert.equal(store().governanceReviews[key].v1.completed, false);
});

test('lobby state follows the current student selection and preserves read-only statuses', () => {
  const mission = { id: 'lobby-mission', status: 'inProgress', completedSteps: 2 };
  const state = { datasetSelections: { student: { [mission.id]: dataset.id } } };
  const resolve = (studentId = 'student', datasets = [dataset], status = mission.status) =>
    getMissionPracticeState({ ...mission, status }, studentId, datasets, state);
  assert.equal(resolve().status, 'inProgress');
  assert.equal(resolve().completedSteps, 0);
  assert.equal(resolve().resumeDestination, 'profiling');
  assert.equal(resolve('other-student').status, 'notStarted');
  assert.equal(resolve('other-student').resumeDestination, 'dataset');
  assert.equal(resolve('student', []).status, 'notStarted');
  for (const status of ['submitted', 'reviewed', 'expired']) {
    assert.equal(resolve('student', [dataset], status).status, status);
  }
  state.datasetSelections.student[mission.id] = [dataset.id];
  assert.equal(resolve().status, 'inProgress');
});
