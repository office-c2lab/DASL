import { getReviewMode } from '../src/components/review/reviewUiState.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { runMissionProfiling } from '../src/pages/student/missions/profiling/missionProfiling.js';
import { getAnalysisReviewTarget } from '../src/pages/student/missions/profiling/missionReviewScope.js';
import {
  getQualityReference,
  getQualityReferenceDetail,
} from '../src/pages/student/missions/profiling/missionQualityReview.js';
import { getQualityEvidence } from '../src/pages/student/missions/profiling/missionReviewEvidence.js';
import {
  canRegisterQualityDraft,
  getPendingQualityDrafts,
  isCurrentQualityReview,
  getQualityReviewEditor,
  getQualityRegistrationReadiness,
} from '../src/pages/student/missions/profiling/missionReviewState.js';
import { getGovernanceAccess } from '../src/pages/student/missions/governance/missionGovernance.js';

const saved = new Map();
globalThis.sessionStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: key => saved.delete(key),
};
const { useStudentMissionStore } = await import('../src/stores/useStudentMissionStore.js');
const store = () => useStudentMissionStore.getState();
const table = [
  ['시설명', '설치연도', '가동률'],
  ['A', 2020, 12.5],
  ['A', 2021, 13.5],
  ['B', 2020, 12.5],
];
const dataset = {
  id: 'facilities',
  currentVersionId: 'v1',
  versions: [{ id: 'v1', fileAssetId: 'file', columns: table[0], rowCount: 3 }],
};
const checks = ['missing', 'duplicates', 'unique', 'statistics', 'distribution'];
const run = (id, columns = table[0], selectedChecks = checks, data = table) => ({
  id,
  ...runMissionProfiling(dataset, columns, selectedChecks, data),
});
const judgment = result => {
  const target = getAnalysisReviewTarget(result);
  return {
    id: 'analysis-review',
    runId: result.id,
    versionId: result.versionId,
    ...target,
    judgment: 'none',
    notes: '선택한 분석 범위의 데이터 품질을 검토했습니다.',
    reference: getQualityReference(result, target.column, target.type),
    referenceDetail: getQualityReferenceDetail(result, target.column, target.type),
  };
};

test('whole-analysis evidence covers selected columns and only applicable checks, and captures an immutable snapshot', () => {
  const result = run('scope');
  const target = getAnalysisReviewTarget(result);
  const evidence = getQualityEvidence(result, target.column, target.type);
  assert.deepEqual(target.columns, table[0]);
  assert.deepEqual(target.checks, checks);
  const text = evidence.evidence.find(item => item.column === '시설명');
  assert.equal(
    text.checks.some(item => item.check === 'statistics'),
    false
  );
  const snapshot = getQualityReferenceDetail(result, target.column, target.type);
  assert.equal(snapshot.kind, 'analysis');
  assert.equal(snapshot.profiles.length, 3);
  assert.equal(snapshot.profiles[0].duplicates, 1);
  result.profiles[0].duplicates = 999;
  assert.equal(snapshot.profiles[0].duplicates, 1);
});

test('one whole-analysis judgment unlocks governance only after assessment completion', () => {
  const key = 'analysis-register',
    result = run('register');
  store().saveProfilingRun(key, result);
  store().switchQualityReviewTarget(key, getAnalysisReviewTarget(result));
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    judgment: 'none',
    notes: '분석 범위 전체의 품질 확인',
  });
  assert.equal(canRegisterQualityDraft(store().qualityReviewDrafts[key], result), true);
  assert.equal(store().addQualityIssue(key, judgment(result)), true);
  assert.equal(store().addQualityIssue(key, { ...judgment(result), id: 'duplicate' }), false);
  assert.equal(store().qualityIssues[key].length, 1);
  assert.deepEqual(store().qualityIssues[key][0].columns, table[0]);
  assert.equal(isCurrentQualityReview(store().qualityIssues[key][0], result), true);
  assert.equal(
    getGovernanceAccess({ dataset, result, issues: store().qualityIssues[key] }).allowed,
    false
  );
  // UI clears the submitted draft before confirming assessment completion.
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '',
    judgment: '',
    evidence: null,
  });
  assert.equal(store().completeProfilingReview(key, result.id), true);
  assert.equal(
    getGovernanceAccess({
      dataset,
      result,
      issues: store().qualityIssues[key],
      completed: store().profilingReviews[key],
    }).allowed,
    true
  );
});

test('identical analysis evidence survives reruns even if column and check ordering changes', () => {
  const key = 'analysis-rerun',
    first = run('first');
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, judgment(first));
  assert.equal(store().completeProfilingReview(key, first.id), true);
  const next = run('next');
  next.columns.reverse();
  next.checks.reverse();
  next.profiles.reverse();
  store().saveProfilingRun(key, next);
  assert.equal(store().qualityIssues[key][0].reviewState, 'valid');
  assert.equal(store().profilingReviews[key].runId, next.id);
  assert.equal(store().qualityIssues[key][0].referenceDetail.profiles[0].name, '시설명');
});

test('changes to any scoped evidence require re-review and can be explicitly updated', () => {
  const key = 'analysis-changed',
    first = run('first');
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, judgment(first));
  const changedTable = structuredClone(table);
  changedTable[1][1] = 2010;
  const changed = run('changed', table[0], checks, changedTable);
  store().saveProfilingRun(key, changed);
  assert.equal(store().qualityIssues[key][0].reviewState, 'needsReview');
  assert.equal(store().completeProfilingReview(key, changed.id), false);
  assert.equal(
    getGovernanceAccess({ dataset, result: changed, issues: store().qualityIssues[key] }).allowed,
    false
  );
  assert.equal(store().beginQualityIssueEdit(key, 'analysis-review'), true);
  assert.equal(store().qualityReviewDrafts[key].basisChanged, true);
  assert.equal(canRegisterQualityDraft(store().qualityReviewDrafts[key], changed), true);
  assert.equal(store().updateQualityIssue(key, 'analysis-review', judgment(changed)), true);
  store().cancelQualityIssueEdit(key);
  assert.equal(isCurrentQualityReview(store().qualityIssues[key][0], changed), true);
  assert.equal(store().completeProfilingReview(key, changed.id), true);
});

test('changed analysis scope requires re-review and editing adopts the current selected scope', () => {
  const key = 'analysis-rescope',
    first = run('first');
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, judgment(first));
  const next = run('rescope', ['설치연도'], ['missing', 'statistics']);
  store().saveProfilingRun(key, next);
  assert.equal(store().qualityIssues[key][0].reviewState, 'needsReview');
  assert.equal(store().qualityIssues[key][0].columns.length, 3);
  store().beginQualityIssueEdit(key, 'analysis-review');
  assert.deepEqual(store().qualityReviewDrafts[key].columns, ['설치연도']);
  assert.deepEqual(store().qualityReviewDrafts[key].checks, ['missing', 'statistics']);
  store().updateQualityIssue(key, 'analysis-review', judgment(next));
  assert.deepEqual(store().qualityIssues[key][0].columns, ['설치연도']);
  assert.equal(store().qualityIssues[key].length, 1);
});

test('whole-analysis drafts survive changed execution scopes without losing separate legacy drafts', () => {
  const key = 'analysis-draft',
    first = run('first');
  store().saveProfilingRun(key, first);
  store().saveQualityReviewDraft(key, {
    runId: first.id,
    column: '시설명',
    type: 'missing',
    judgment: '',
    notes: '기존 개별 검토 작성 내용',
  });
  store().switchQualityReviewTarget(key, getAnalysisReviewTarget(first));
  assert.equal(store().qualityReviewDrafts[key].notes, '');
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '전체 품질 검토 작성 내용',
    judgment: 'needs_check',
  });
  const next = run('draft-next', ['시설명', '설치연도']);
  store().saveProfilingRun(key, next);
  const drafts = getPendingQualityDrafts(
    next,
    store().qualityReviewDrafts[key],
    store().qualityReviewDraftBank[key]
  );
  assert.equal(drafts.length, 2);
  assert.equal(store().qualityReviewDrafts[key].notes, '전체 품질 검토 작성 내용');
  assert.deepEqual(store().qualityReviewDrafts[key].columns, next.columns);
  assert.equal(store().qualityReviewDrafts[key].basisChanged, true);
  assert.equal(store().qualityIssues[key].length, 0);
});

test('registering an overall judgment preserves earlier individual records without counting them twice', () => {
  const key = 'analysis-legacy',
    first = run('first');
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, {
    id: 'legacy',
    runId: first.id,
    versionId: first.versionId,
    column: '시설명',
    type: 'duplicates',
    judgment: 'needs_check',
    notes: '시설명 중복 확인 필요',
  });
  store().addQualityIssue(key, judgment(first));
  assert.equal(store().qualityIssues[key].length, 2);
  assert.equal(store().qualityIssues[key][0].notes, '시설명 중복 확인 필요');
  assert.equal(store().qualityIssues[key][0].reviewState, 'superseded');
  assert.equal(
    store().qualityIssues[key].filter(issue => isCurrentQualityReview(issue, first)).length,
    1
  );
  const next = run('legacy-next');
  store().saveProfilingRun(key, next);
  assert.equal(store().qualityIssues[key][0].reviewState, 'superseded');
  assert.equal(
    store().qualityIssues[key].filter(issue => isCurrentQualityReview(issue, next)).length,
    1
  );
});

test('a saved whole-analysis judgment is shown in the editor without creating a dirty draft or resetting completion', () => {
  const key = 'inline-saved',
    result = run('inline');
  store().saveProfilingRun(key, result);
  store().addQualityIssue(key, judgment(result));
  store().completeProfilingReview(key, result.id);
  const editor = getQualityReviewEditor({
    result,
    activeDraft: store().qualityReviewDrafts[key],
    issues: store().qualityIssues[key],
  });
  assert.equal(editor.notes, judgment(result).notes);
  assert.equal(editor.judgment, 'none');
  assert.equal(editor.editingIssueId, 'analysis-review');
  assert.equal(store().qualityReviewDrafts[key], null);
  assert.equal(store().profilingReviews[key].runId, result.id);
  assert.equal(store().qualityIssues[key].length, 1);
  store().saveQualityReviewDraft(key, { ...editor, notes: '미등록 수정 내용' });
  const readOnlyEditor = getQualityReviewEditor({
    result,
    activeDraft: store().qualityReviewDrafts[key],
    issues: store().qualityIssues[key],
    readOnly: true,
  });
  assert.equal(readOnlyEditor.notes, judgment(result).notes);
});

test('inline edits save to the same judgment and cancellation restores the registered content', () => {
  const key = 'inline-edit',
    result = run('inline-edit');
  store().saveProfilingRun(key, result);
  store().addQualityIssue(key, judgment(result));
  const before = getQualityReviewEditor({ result, issues: store().qualityIssues[key] });
  store().saveQualityReviewDraft(key, { ...before, notes: '수정 내용' });
  assert.equal(canRegisterQualityDraft(store().qualityReviewDrafts[key], result), true);
  store().cancelQualityIssueEdit(key);
  assert.equal(
    getQualityReviewEditor({
      result,
      activeDraft: store().qualityReviewDrafts[key],
      issues: store().qualityIssues[key],
    }).notes,
    judgment(result).notes
  );
  store().saveQualityReviewDraft(key, { ...before, notes: '최종 수정 내용' });
  assert.equal(
    store().updateQualityIssue(key, before.editingIssueId, {
      ...judgment(result),
      notes: '최종 수정 내용',
    }),
    true
  );
  store().cancelQualityIssueEdit(key);
  assert.equal(store().completeProfilingReview(key, result.id), true);
  assert.equal(store().qualityIssues[key].length, 1);
  assert.equal(
    getQualityReviewEditor({
      result,
      activeDraft: store().qualityReviewDrafts[key],
      issues: store().qualityIssues[key],
    }).notes,
    '최종 수정 내용'
  );
});

test('inline re-review uses the current scope and can be confirmed without first changing the saved text', () => {
  const key = 'inline-recheck',
    first = run('before');
  store().saveProfilingRun(key, first);
  store().addQualityIssue(key, judgment(first));
  const next = run('after', ['설치연도'], ['missing', 'statistics']);
  store().saveProfilingRun(key, next);
  const editor = getQualityReviewEditor({
    result: next,
    activeDraft: store().qualityReviewDrafts[key],
    issues: store().qualityIssues[key],
  });
  assert.deepEqual(editor.columns, ['설치연도']);
  assert.equal(editor.basisChanged, true);
  assert.equal(editor.notes, judgment(first).notes);
  assert.equal(canRegisterQualityDraft(editor, next), true);
  assert.equal(store().qualityReviewDrafts[key], null);
  assert.equal(
    store().updateQualityIssue(key, editor.editingIssueId, {
      ...judgment(next),
      notes: editor.notes,
    }),
    true
  );
  assert.equal(store().completeProfilingReview(key, next.id), true);
});

test('registration reports the missing field and still rejects duplicates or stale analysis after enabling the submit button', () => {
  const result = run('registration-validation');
  let draft = { ...getAnalysisReviewTarget(result), runId: result.id, notes: '', judgment: '' };
  assert.equal(getQualityRegistrationReadiness({ result, draft }).field, 'judgment');
  draft = { ...draft, judgment: 'none' };
  assert.equal(getQualityRegistrationReadiness({ result, draft }).field, 'notes');
  draft = { ...draft, notes: '전체 분석 결과를 확인했습니다.' };
  assert.equal(getQualityRegistrationReadiness({ result, draft }).canRegister, true);
  const registered = judgment(result);
  assert.equal(
    getQualityRegistrationReadiness({ result, draft, issues: [registered] }).field,
    'duplicate'
  );
  assert.equal(
    getQualityRegistrationReadiness({
      result,
      draft: { ...draft, editingIssueId: registered.id },
      issues: [registered],
    }).canRegister,
    true
  );
  assert.equal(
    getQualityRegistrationReadiness({ result, draft: { ...draft, runId: 'old-run' } }).field,
    'scope'
  );
});

test('profiling shares view-edit-cancel modes and never changes a saved judgment merely by viewing it', () => {
  const key = 'profiling-explicit-mode',
    result = run('explicit-mode');
  store().saveProfilingRun(key, result);
  store().addQualityIssue(key, judgment(result));
  store().completeProfilingReview(key, result.id);
  const mode = () => {
    const active = store().qualityReviewDrafts[key];
    const editor = getQualityReviewEditor({
      result,
      activeDraft: active,
      issues: store().qualityIssues[key],
    });
    return getReviewMode({
      registered: Boolean(editor.editingIssueId),
      editing: Boolean(active?.editingIssueId),
    });
  };
  assert.equal(mode(), 'view');
  assert.equal(store().profilingReviews[key].runId, result.id);
  store().beginQualityIssueEdit(key, 'analysis-review');
  assert.equal(mode(), 'edit');
  store().saveQualityReviewDraft(key, {
    ...store().qualityReviewDrafts[key],
    notes: '아직 등록하지 않은 수정',
  });
  store().cancelQualityIssueEdit(key);
  store().completeProfilingReview(key, result.id);
  assert.equal(mode(), 'view');
  assert.equal(store().qualityIssues[key][0].notes, judgment(result).notes);
});
