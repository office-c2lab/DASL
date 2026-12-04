import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectColumnType,
  parseProfilingNumber,
  supportsProfilingCheck,
} from '../src/pages/student/missions/profilingTypes.js';
import { runMissionProfiling } from '../src/pages/student/missions/missionProfiling.js';
import { getReviewReadiness } from '../src/pages/student/missions/missionReviewState.js';
import {
  getQualityReference,
  getQualityReferenceDetail,
} from '../src/pages/student/missions/missionQualityReview.js';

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
    ready({ issues: [evidence(result)], activeDraft: { runId: result.id, notes: '작성중' } })
      .canComplete,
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
  assert.equal(store().qualityReviewDrafts[key].notes, '');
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
  store().addQualityIssue(key, { ...evidence(result), runId: 'run2' });
  assert.equal(store().completeProfilingReview(key, 'run2'), true);
});
