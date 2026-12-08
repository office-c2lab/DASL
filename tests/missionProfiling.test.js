import { profileTable } from '../src/pages/admin/datasets/datasetFile.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectColumnType,
  parseProfilingNumber,
  supportsProfilingCheck,
} from '../src/services/profiling/profilingTypes.js';
import { runMissionProfiling } from '../src/pages/student/missions/profiling/missionProfiling.js';
import {
  getReviewReadiness,
  getPendingQualityDrafts,
  qualityDraftContext,
  getQualityHistoryGroups,
  getReviewResultView,
  isCurrentQualityReview,
  canRegisterQualityDraft,
  findDuplicateQualityReview,
} from '../src/pages/student/missions/profiling/missionReviewState.js';
import {
  getQualityReference,
  getQualityReferenceDetail,
} from '../src/pages/student/missions/profiling/missionQualityReview.js';

const table = [
  ['수량', '지역', '시설코드', '설치일자', '운영여부', '혼합'],
  ['1', '춘천', '001', '2024-02-29', '1', '1'],
  ['2.5', '춘천', '123', '2025-01-01', '0', '확인중'],
  ['3', '서울', '001', '2025-02-28', '1', '2'],
];
const dataset = {
  currentVersionId: 'v1',
  versions: [{ id: 'v1', fileAssetId: 'file1', columns: table[0], rowCount: 3 }],
};
const run = (
  checks = ['missing', 'duplicates', 'unique', 'statistics', 'distribution'],
  columns = table[0]
) => ({ id: 'run1', ...runMissionProfiling(dataset, columns, checks, table) });
const evidence = result => ({
  id: 'issue1',
  runId: result.id,
  versionId: result.versionId,
  column: '지역',
  type: 'duplicates',
  notes: '동일 지역의 시설이므로 반복값을 허용합니다.',
  judgment: 'none',
  reference: getQualityReference(result, '지역', 'duplicates'),
});

test('types distinguish integer, real, text, dates, booleans, mixed values and identifiers', () => {
  for (const [name, values, expected] of [
    ['수량', [1, '2', null], '정수'],
    ['수량', ['1', '2.5'], '실수'],
    ['명칭', ['춘천', '서울'], '문자'],
    ['설치일자', ['20240229', '2025-1-1'], '날짜'],
    ['날짜', [new Date('2024-02-29')], '날짜'],
    ['운영여부', ['1', '0'], '논리'],
    ['isActive', ['0', '1'], '논리'],
    ['값', [true, 'false'], '논리'],
    ['값', ['2', '보류'], '혼합'],
    ['번호', ['10', '20'], '식별 코드'],
    ['값', ['001', '123'], '식별 코드'],
    ['값', ['9007199254740993'], '식별 코드'],
    ['userId', ['123'], '식별 코드'],
    ['paid', ['2'], '정수'],
    ['island', ['0', '1'], '정수'],
    ['값', ['', null], '값 없음'],
  ])
    assert.equal(detectColumnType(name, values).type, expected, `${name}: ${values}`);
  assert.equal(detectColumnType('날짜', ['2025-02-29']).type, '문자');
  assert.equal(detectColumnType('날짜', ['2024-02-29', '2025-02-29']).type, '혼합');
  assert.equal(detectColumnType('날짜', ['2024-01-01T25:00:00Z']).type, '문자');
});
test('numeric parsing rejects malformed grouping and accepts finite decimal/exponential values', () => {
  for (const value of ['1,2', '0x10', 'Infinity', '1e999', true, '', null])
    assert.equal(parseProfilingNumber(value), null);
  assert.equal(parseProfilingNumber('1,234.5'), 1234.5);
  assert.equal(parseProfilingNumber('-1e3'), -1000);
});
test('full-file engine applies statistics only to numeric columns and retains categorical codes', () => {
  const result = run();
  assert.equal(result.analysisVersion, 2);
  assert.deepEqual(
    result.profiles.map(profile => profile.type),
    ['실수', '문자', '식별 코드', '날짜', '논리', '혼합']
  );
  assert.ok(Math.abs(result.profiles[0].statistics.mean - 6.5 / 3) < 1e-12);
  for (const profile of result.profiles.slice(1)) {
    assert.equal(supportsProfilingCheck(profile, 'statistics'), false);
    assert.equal(profile.checks.includes('statistics'), false);
    assert.equal(profile.statistics, undefined);
    assert.equal(profile.distribution.kind, 'categorical');
  }
  assert.equal(result.profiles[2].distribution.mode.label, '001');
  assert.equal(result.profiles[1].distribution.mode.count, 2);
  assert.equal(
    result.profiles[0].distribution.data.reduce((sum, bin) => sum + bin.count, 0),
    3
  );
  assert.throws(() => run(['statistics'], ['지역']), /숫자형/);
});
test('completion requires evidence for the current run even when a legacy summary exists', () => {
  const result = run();
  const ready = overrides => getReviewReadiness({ result, ...overrides });
  assert.equal(ready({}).canComplete, false);
  assert.equal(ready({ issues: [evidence(result)] }).canComplete, true);
  assert.equal(ready({ issues: [{ ...evidence(result), runId: 'old' }] }).canComplete, false);
  assert.equal(ready({ issues: [{ ...evidence(result), notes: ' ' }] }).canComplete, false);
  assert.equal(ready({ issues: [{ ...evidence(result), type: 'statistics' }] }).canComplete, false);
  assert.equal(
    ready({ summary: { runId: result.id, notes: '중복은 지역별 집계 시 유의해야 합니다.' } })
      .canComplete,
    false
  );
  assert.equal(ready({ summary: { runId: 'old', notes: '이전 판단' } }).canComplete, false);
  assert.equal(
    ready({
      issues: [evidence(result)],
      activeDraft: { runId: result.id, column: '지역', type: 'duplicates', notes: '작성중' },
    }).canComplete,
    false
  );
  assert.equal(
    ready({ issues: [evidence(result)], conditions: { columns: ['지역'], checks: result.checks } })
      .canComplete,
    false
  );
  assert.equal(
    ready({ result: { ...result, analysisVersion: undefined }, issues: [evidence(result)] })
      .canComplete,
    false
  );
});

// Browser persistence replacement for exercising actual store actions in Node.
const values = new Map();
globalThis.sessionStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key),
};
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const store = () => useStudentMissionStore.getState();

test('target switches protect and restore drafts by run, column and check', () => {
  const key = 'draft-test';
  store().saveProfilingRun(key, run());
  store().saveQualityReviewDraft(key, {
    runId: 'run1',
    column: '수량',
    type: 'statistics',
    notes: '수량 검토중',
    judgment: 'needs_check',
  });
  store().switchQualityReviewTarget(key, { column: '지역' });
  assert.equal(store().qualityReviewDrafts[key].type, 'missing');
  assert.equal(store().qualityReviewDrafts[key].notes, '');
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '지역 검토중',
  });
  store().switchQualityReviewTarget(key, { column: '수량', type: 'statistics' });
  assert.equal(store().qualityReviewDrafts[key].notes, '수량 검토중');
  assert.equal(store().qualityReviewDrafts[key].judgment, 'needs_check');
  store().switchQualityReviewTarget(key, { type: 'duplicates' });
  assert.equal(store().qualityReviewDrafts[key].notes, '');
  store().switchQualityReviewTarget(key, { type: 'statistics' });
  assert.equal(store().qualityReviewDrafts[key].notes, '수량 검토중');
  store().saveProfilingRun(key, { ...run(), id: 'run2' });
  store().switchQualityReviewTarget(key, { column: '수량', type: 'statistics' });
  assert.equal(store().qualityReviewDrafts[key].notes, '수량 검토중');
});
test('store enforces completion and keeps evidence immutable across reruns and edits', () => {
  const key = 'review-test';
  const result = run();
  store().saveProfilingRun(key, result);
  assert.equal(store().completeProfilingReview(key, result.id), false);
  const issue = {
    ...evidence(result),
    referenceDetail: getQualityReferenceDetail(result, '지역', 'distribution'),
  };
  store().addQualityIssue(key, issue);
  assert.equal(store().completeProfilingReview(key, result.id), true);
  store().saveQualityReviewDraft(key, {
    runId: result.id,
    column: '수량',
    type: 'missing',
    notes: '기존 초안',
    judgment: '',
  });
  assert.equal(store().completeProfilingReview(key, result.id), false);
  assert.equal(store().beginQualityIssueEdit(key, issue.id), true);
  store().switchQualityReviewTarget(key, { column: '수량', type: 'missing' });
  store().cancelQualityIssueEdit(key);
  assert.equal(store().qualityReviewDrafts[key].notes, '기존 초안');
  store().beginQualityIssueEdit(key, issue.id);
  assert.equal(store().updateQualityIssue(key, issue.id, { ...issue, notes: '수정한 판단' }), true);
  assert.equal(store().qualityIssues[key].length, 1);
  store().cancelQualityIssueEdit(key);
  store().saveProfilingRun(key, { ...run(), id: 'run2', rowCount: 100 });
  assert.equal(store().qualityIssues[key][0].reference[0].value, 3);
  assert.equal(store().qualityIssues[key][0].referenceDetail.mode.count, 2);
  assert.equal(store().completeProfilingReview(key, 'run2'), false);
  useStudentMissionStore.setState({
    qualityReviewSummaries: { [key]: { run2: { runId: 'run2', notes: '이전 종합 판단' } } },
  });
  assert.equal(store().completeProfilingReview(key, 'run2'), false);
  const current = store().profilingRuns[key];
  assert.equal(store().addQualityIssue(key, { ...evidence(current), id: 'issue2' }), false);
  for (const draft of getPendingQualityDrafts(
    current,
    store().qualityReviewDrafts[key],
    store().qualityReviewDraftBank[key]
  ))
    store().discardQualityReviewDraft(key, qualityDraftContext(draft));
  assert.equal(store().updateQualityIssue(key, issue.id, evidence(current)), true);
  assert.equal(store().completeProfilingReview(key, 'run2'), true);
});

test('administrator/professor dataset adapter and student engine calculate identical full-file profiles', () => {
  const managed = profileTable(table);
  const student = run();
  assert.equal(managed.analysisVersion, student.analysisVersion);
  assert.equal(managed.rowCount, student.rowCount);
  managed.profiles.forEach((profile, index) => {
    const peer = student.profiles[index];
    assert.equal(profile.type, peer.type);
    for (const key of ['missing', 'duplicates', 'unique']) assert.equal(profile[key], peer[key]);
    assert.deepEqual(profile.statistics, peer.statistics);
    assert.deepEqual(profile.distributionSummary, peer.distribution);
    assert.deepEqual(profile.distribution, peer.distribution.data);
  });
});

test('duplicate judgments are blocked on creation and retargeting, while edits retain identity', () => {
  const key = 'duplicates-test',
    result = run();
  store().saveProfilingRun(key, result);
  const first = evidence(result);
  assert.equal(store().addQualityIssue(key, first), true);
  assert.equal(
    store().addQualityIssue(key, { ...first, id: 'duplicate', judgment: 'issue' }),
    false
  );
  const other = { ...first, id: 'other', type: 'unique' };
  assert.equal(store().addQualityIssue(key, other), true);
  assert.equal(store().updateQualityIssue(key, 'other', { ...other, type: 'duplicates' }), false);
  assert.equal(store().updateQualityIssue(key, first.id, { ...first, notes: '수정 근거' }), true);
  assert.equal(store().qualityIssues[key].length, 2);
  store().saveProfilingRun(key, { ...result, id: 'next-run' });
  assert.equal(
    store().addQualityIssue(key, { ...first, id: 'next-issue', runId: 'next-run' }),
    false
  );
});

test('hidden unregistered drafts block completion and can be resumed or discarded without losing other drafts', () => {
  const key = 'hidden-drafts',
    result = run();
  store().saveProfilingRun(key, result);
  store().addQualityIssue(key, evidence(result));
  const hidden = {
    runId: result.id,
    column: '수량',
    type: 'statistics',
    notes: '아직 등록하지 않은 근거',
    judgment: 'needs_check',
  };
  store().saveQualityReviewDraft(key, hidden);
  store().switchQualityReviewTarget(key, { column: '지역', type: 'unique' });
  assert.equal(store().qualityReviewDrafts[key].notes, '');
  assert.equal(store().completeProfilingReview(key, result.id), false);
  let pending = getPendingQualityDrafts(
    result,
    store().qualityReviewDrafts[key],
    store().qualityReviewDraftBank[key]
  );
  assert.equal(pending.length, 1);
  assert.equal(pending[0].column, '수량');
  assert.equal(store().resumeQualityReviewDraft(key, qualityDraftContext(hidden)), true);
  assert.equal(store().qualityReviewDrafts[key].notes, hidden.notes);
  store().beginQualityIssueEdit(key, 'issue1');
  pending = getPendingQualityDrafts(
    result,
    store().qualityReviewDrafts[key],
    store().qualityReviewDraftBank[key]
  );
  assert.equal(pending.length, 2);
  store().discardQualityReviewDraft(key, qualityDraftContext(hidden));
  store().cancelQualityIssueEdit(key);
  assert.equal(
    getPendingQualityDrafts(
      result,
      store().qualityReviewDrafts[key],
      store().qualityReviewDraftBank[key]
    ).length,
    0
  );
  assert.equal(store().completeProfilingReview(key, result.id), true);
});

test('an empty current draft overrides a stale edit-session backup and previous-run drafts do not block completion', () => {
  const result = run();
  const blank = { runId: result.id, column: '수량', type: 'missing', notes: '', judgment: '' };
  const stale = { ...blank, notes: '등록 전 예전 초안' };
  const edit = {
    ...blank,
    column: '지역',
    editingIssueId: 'editing',
    notes: '수정중',
    previousDraft: stale,
  };
  const bank = {
    [qualityDraftContext(blank)]: blank,
    [qualityDraftContext(edit)]: edit,
    old: { ...stale, runId: 'old' },
  };
  const pending = getPendingQualityDrafts(result, blank, bank);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].editingIssueId, 'editing');
  assert.equal(
    getReviewReadiness({
      result,
      issues: [evidence(result)],
      activeDraft: blank,
      draftBank: { old: { ...stale, runId: 'old' } },
    }).canComplete,
    true
  );
});

test('history summaries separate current execution from previous records and review checks map to central tabs', () => {
  const result = run();
  const issues = [
    evidence(result),
    { ...evidence(result), id: 'old-run', runId: 'old' },
    { ...evidence(result), id: 'old-version', versionId: 'old' },
  ];
  const groups = getQualityHistoryGroups(issues, result);
  assert.deepEqual(
    groups.current.map(item => item.id),
    ['issue1']
  );
  assert.deepEqual(
    groups.previous.map(item => item.id),
    ['old-run', 'old-version']
  );
  assert.equal(getReviewResultView('distribution'), 'distribution');
  for (const check of ['missing', 'duplicates', 'unique', 'statistics'])
    assert.equal(getReviewResultView(check), 'result');
});

test('distribution snapshots retain exact bins and frequencies when current results change', () => {
  const result = run();
  const numeric = getQualityReferenceDetail(result, '수량', 'distribution');
  const categorical = getQualityReferenceDetail(result, '지역', 'distribution');
  const originalCount = numeric.data[0].count;
  result.profiles[0].distribution.data[0].count = 999;
  result.profiles[1].distribution.mode.count = 999;
  assert.equal(numeric.data[0].count, originalCount);
  assert.equal(
    numeric.data.reduce((sum, item) => sum + item.count, 0),
    3
  );
  assert.equal(categorical.mode.count, 2);
  assert.equal(categorical.data.find(item => item.label === '춘천').count, 2);
});

function makeJudgment(result, column, type, id) {
  return {
    id,
    runId: result.id,
    versionId: result.versionId,
    column,
    type,
    judgment: 'none',
    notes: '분석 근거를 확인했습니다.',
    reference: getQualityReference(result, column, type),
    referenceDetail: getQualityReferenceDetail(result, column, type),
  };
}
function pendingFor(key) {
  return getPendingQualityDrafts(
    store().profilingRuns[key],
    store().qualityReviewDrafts[key],
    store().qualityReviewDraftBank[key]
  );
}

test('identical reruns retain judgments, snapshots, identities and completed status', () => {
  const key = 'same-evidence',
    first = run();
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, makeJudgment(first, '지역', 'distribution', 'same1'));
  assert.equal(store().completeProfilingReview(key, first.id), true);
  const saved = structuredClone(store().qualityIssues[key][0]);
  const second = { ...run(), id: 'same-second' };
  store().saveProfilingRun(key, second);
  const retained = store().qualityIssues[key][0];
  assert.equal(retained.id, saved.id);
  assert.equal(retained.runId, first.id);
  assert.equal(retained.validatedRunId, second.id);
  assert.equal(retained.reviewState, 'valid');
  assert.deepEqual(retained.reference, saved.reference);
  assert.deepEqual(retained.referenceDetail, saved.referenceDetail);
  assert.equal(isCurrentQualityReview(retained, second), true);
  assert.equal(store().profilingReviews[key].runId, second.id);
  store().saveProfilingRun(key, { ...run(), id: 'same-third' });
  assert.equal(store().qualityIssues[key].length, 1);
  assert.equal(
    isCurrentQualityReview(store().qualityIssues[key][0], store().profilingRuns[key]),
    true
  );
});

test('only changed check evidence needs review and summary counts exclude stale judgments', () => {
  const key = 'partial-evidence',
    first = run();
  store().saveProfilingRun(key, first);
  for (const type of ['missing', 'duplicates', 'distribution'])
    store().addQualityIssue(key, makeJudgment(first, '지역', type, `partial-${type}`));
  store().completeProfilingReview(key, first.id);
  const changedTable = structuredClone(table);
  changedTable[2][1] = '서울';
  changedTable[3][1] = '부산';
  const nextDataset = {
    currentVersionId: 'v2',
    versions: [{ ...dataset.versions[0], id: 'v2', fileAssetId: 'file2' }],
  };
  const second = {
    id: 'partial-second',
    ...runMissionProfiling(nextDataset, table[0], first.checks, changedTable),
  };
  store().saveProfilingRun(key, second);
  const records = store().qualityIssues[key];
  assert.equal(records.find(item => item.type === 'missing').reviewState, 'valid');
  assert.equal(records.find(item => item.type === 'duplicates').reviewState, 'needsReview');
  assert.equal(records.find(item => item.type === 'distribution').reviewState, 'needsReview');
  assert.equal(records.filter(item => isCurrentQualityReview(item, second)).length, 1);
  assert.equal(store().profilingReviews[key], null);
  assert.equal(store().completeProfilingReview(key, second.id), false);
  assert.match(getReviewReadiness({ result: second, issues: records }).reason, /2건.*재검토/);
  for (const type of ['duplicates', 'distribution']) {
    assert.equal(store().beginQualityIssueEdit(key, `partial-${type}`), true);
    assert.equal(store().qualityReviewDrafts[key].basisChanged, true);
    assert.equal(canRegisterQualityDraft(store().qualityReviewDrafts[key], second), true);
    assert.equal(
      store().updateQualityIssue(
        key,
        `partial-${type}`,
        makeJudgment(second, '지역', type, `partial-${type}`)
      ),
      true
    );
    store().cancelQualityIssueEdit(key);
  }
  assert.equal(
    store().qualityIssues[key].filter(item => isCurrentQualityReview(item, second)).length,
    3
  );
  assert.equal(store().completeProfilingReview(key, second.id), true);
});

test('removed checks remain archived and recover when unchanged evidence is selected again', () => {
  const key = 'removed-target',
    first = run();
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, makeJudgment(first, '지역', 'distribution', 'removed'));
  const second = { ...run(['missing']), id: 'without-distribution' };
  store().saveProfilingRun(key, second);
  assert.equal(store().qualityIssues[key][0].reviewState, 'inactive');
  assert.equal(
    store().qualityIssues[key].filter(item => isCurrentQualityReview(item, second)).length,
    0
  );
  store().saveProfilingRun(key, { ...run(), id: 'restored-target' });
  assert.equal(store().qualityIssues[key][0].reviewState, 'valid');
  assert.equal(store().qualityIssues[key].length, 1);
});

test('reruns preserve active and hidden unregistered drafts without registering them', () => {
  const key = 'rerun-drafts',
    first = run();
  store().saveProfilingRun(key, first);
  store().saveQualityReviewDraft(key, {
    runId: first.id,
    column: '지역',
    type: 'distribution',
    notes: '분포 판단 작성중',
    judgment: 'needs_check',
  });
  store().switchQualityReviewTarget(key, { column: '수량', type: 'statistics' });
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '수량 판단 작성중',
    judgment: 'none',
  });
  const changed = structuredClone(run());
  changed.id = 'draft-second';
  changed.profiles.find(item => item.name === '지역').distribution.data[0].count += 1;
  store().saveProfilingRun(key, changed);
  const pending = pendingFor(key);
  assert.equal(pending.length, 2);
  assert.equal(store().qualityIssues[key].length, 0);
  assert.equal(pending.find(item => item.column === '지역').basisChanged, true);
  assert.equal(pending.find(item => item.column === '수량').basisChanged, false);
  assert.equal(store().qualityReviewDrafts[key].notes, '수량 판단 작성중');
  store().saveProfilingRun(key, { ...run(['missing'], ['수량']), id: 'draft-third' });
  assert.equal(pendingFor(key).length, 2);
  assert.ok(pendingFor(key).every(item => item.unavailable));
  assert.equal(store().qualityReviewDrafts[key], null);
  assert.equal(store().completeProfilingReview(key, 'draft-third'), false);
  store().saveProfilingRun(key, { ...run(), id: 'draft-fourth' });
  assert.equal(pendingFor(key).length, 2);
  assert.ok(pendingFor(key).every(item => !item.unavailable));
  const quantity = pendingFor(key).find(item => item.column === '수량');
  assert.equal(store().resumeQualityReviewDraft(key, qualityDraftContext(quantity)), true);
  assert.equal(store().qualityReviewDrafts[key].notes, '수량 판단 작성중');
});

test('edit-session backups survive reruns and can still be cancelled without losing the prior draft', () => {
  const key = 'rerun-edit',
    first = run();
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, makeJudgment(first, '지역', 'duplicates', 'editing-rerun'));
  store().saveQualityReviewDraft(key, {
    runId: first.id,
    column: '수량',
    type: 'statistics',
    notes: '별도 작성중 근거',
    judgment: '',
  });
  store().beginQualityIssueEdit(key, 'editing-rerun');
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '등록된 판단 수정중',
  });
  store().saveProfilingRun(key, { ...run(), id: 'editing-second' });
  assert.equal(pendingFor(key).length, 2);
  assert.equal(store().qualityReviewDrafts[key].editingIssueId, 'editing-rerun');
  assert.equal(store().qualityReviewDrafts[key].notes, '등록된 판단 수정중');
  store().cancelQualityIssueEdit(key);
  assert.equal(store().qualityReviewDrafts[key].notes, '별도 작성중 근거');
  assert.equal(store().qualityReviewDrafts[key].runId, 'editing-second');
  assert.equal(pendingFor(key).length, 1);
});

test('legacy repeated judgments retain their snapshots but only the latest contributes to summaries', () => {
  const key = 'legacy-duplicates',
    first = run();
  store().saveProfilingRun(key, first);
  const older = makeJudgment(first, '지역', 'duplicates', 'legacy-older');
  const newer = { ...older, id: 'legacy-newer', judgment: 'issue', notes: '나중에 수정한 판단' };
  useStudentMissionStore.setState(state => ({
    qualityIssues: { ...state.qualityIssues, [key]: [older, newer] },
  }));
  const second = { ...run(), id: 'legacy-rerun' };
  store().saveProfilingRun(key, second);
  const records = store().qualityIssues[key];
  assert.equal(records.length, 2);
  assert.equal(records[0].reviewState, 'superseded');
  assert.deepEqual(records[0].reference, older.reference);
  assert.equal(records.filter(issue => isCurrentQualityReview(issue, second)).length, 1);
  assert.equal(records.find(issue => isCurrentQualityReview(issue, second)).id, newer.id);
  assert.equal(store().beginQualityIssueEdit(key, older.id), false);
});

test('superseded judgments do not block creation or editing while active judgments still block duplicates', () => {
  const key = 'superseded-duplicates',
    result = run();
  store().saveProfilingRun(key, result);
  const archived = { ...evidence(result), id: 'archived', reviewState: 'superseded' };
  useStudentMissionStore.setState(state => ({
    qualityIssues: { ...state.qualityIssues, [key]: [archived] },
  }));
  const fresh = { ...evidence(result), id: 'fresh' };
  assert.equal(findDuplicateQualityReview([archived], fresh), undefined);
  assert.equal(store().addQualityIssue(key, fresh), true);
  assert.equal(store().updateQualityIssue(key, fresh.id, { ...fresh, notes: '수정한 근거' }), true);
  const active = store().qualityIssues[key].find(issue => issue.id === fresh.id);
  assert.equal(findDuplicateQualityReview([archived, active], fresh)?.id, fresh.id);
  assert.equal(findDuplicateQualityReview([archived, active], fresh, fresh.id), undefined);
  assert.equal(store().addQualityIssue(key, { ...fresh, id: 'duplicate' }), false);
});
