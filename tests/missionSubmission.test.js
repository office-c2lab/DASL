import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyReport,
  getSubmissionReviewState,
  formatSubmissionDate,
  getSubmissionError,
  getSubmissionTitle,
  getSubmissionEntryAccess,
} from '../src/pages/student/missions/submission/missionSubmission.js';
import {
  buildMissionAssistantAnswer,
  getMissionAssistantQuestions,
} from '../src/services/missionAiAssistantMock.js';

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useStudentSubmissionStore } = await import('../src/stores/useStudentSubmissionStore.js');
const state = () => useStudentSubmissionStore.getState();
const key = JSON.stringify(['student1', 'mission1']);
const otherKey = JSON.stringify(['student2', 'mission1']);
const report = {
  interpretation: '수치를 비교했습니다.',
  implications: '추가 조사가 필요합니다.',
  sharingDecision: 'public',
  sharingReason: '지역 단위 집계 결과로 직접 식별 정보가 없습니다.',
};
const saved = {
  dashboard: {
    title: '대시보드',
    widgets: [
      {
        id: 'widget1',
        title: '분석',
        type: 'table',
        runId: 'run1',
        layout: { x: 0, y: 0, w: 12, h: 9 },
      },
    ],
  },
  runs: [
    {
      id: 'run1',
      resultName: '데이터 조회',
      targetName: '측정 데이터',
      sourceSnapshot: { versionId: 'v1' },
      result: { columns: ['지역', '측정값'], rows: [['A', 10]] },
    },
  ],
  completedRunId: 'run1',
  savedAt: '2026-12-09T00:00:00Z',
};

test('reports follow the selected dataset while earlier submitted reports remain separate', async () => {
  const contextKey = JSON.stringify(['student-scope', 'mission-scope']);
  const dashboardFor = datasetId => {
    const dashboard = structuredClone(saved);
    dashboard.datasetId = datasetId;
    dashboard.runs[0].sourceSnapshot.datasetId = datasetId;
    return dashboard;
  };
  const a = dashboardFor('population');
  const b = dashboardFor('facilities');
  assert.equal(state().updateDraft(contextKey, { ...report, datasetId: 'population' }), true);
  assert.equal(state().submit(contextKey, a), true);
  assert.equal(state().updateDraft(contextKey, { ...report, datasetId: 'facilities' }), true);
  assert.equal(state().submit(contextKey, b), true);
  assert.deepEqual(
    state().submissions[contextKey].map(item => item.savedDashboard.datasetId),
    ['facilities', 'population']
  );
  assert.equal(state().beginEdit(contextKey, a), true);
  assert.equal(
    state().updateDraft(contextKey, {
      datasetId: 'population',
      interpretation: '인구 자료를 수정했습니다.',
    }),
    true
  );
  assert.equal(state().saveEdit(contextKey), true);
  assert.equal(state().submit(contextKey, a), true);
  assert.equal(
    state().submissions[contextKey][0].report.interpretation,
    '인구 자료를 수정했습니다.'
  );
  assert.equal(state().submissions[contextKey][1].savedDashboard.datasetId, 'facilities');
  await useStudentSubmissionStore.persist.rehydrate();
  assert.equal(state().submissions[contextKey].length, 3);
});

test('report submission requires a saved dashboard and both nonblank report sections', () => {
  assert.match(getSubmissionError(report), /대시보드/);
  assert.match(getSubmissionError(report, { dashboard: { widgets: [] } }), /대시보드/);
  assert.match(getSubmissionError(emptyReport, saved), /해석/);
  assert.match(getSubmissionError({ ...report, implications: '  ' }, saved), /시사점/);
  assert.equal(getSubmissionError(report, saved), '');
});

test('report drafts and immutable submitted snapshots are scoped, persisted and locked after submission', async () => {
  useStudentSubmissionStore.setState({ drafts: {}, submissions: {} });
  assert.equal(state().updateDraft(key, { interpretation: report.interpretation }), true);
  assert.equal(state().submit(key, saved), false);
  assert.equal(
    state().updateDraft(key, {
      implications: report.implications,
      sharingDecision: report.sharingDecision,
      sharingReason: report.sharingReason,
    }),
    true
  );
  assert.equal(state().updateDraft(otherKey, { interpretation: '다른 학생' }), true);
  await useStudentSubmissionStore.persist.rehydrate();
  assert.deepEqual(state().drafts[key], report);
  const dashboard = structuredClone(saved);
  assert.equal(state().submit(key, dashboard), true);
  dashboard.dashboard.widgets[0].title = '이후 수정';
  dashboard.runs[0].result.rows[0][1] = 999;
  assert.deepEqual(state().submissions[key][0].savedDashboard, saved);
  assert.deepEqual(state().submissions[key][0].report, report);
  assert.equal(state().updateDraft(key, { interpretation: '변경' }), false);
  assert.equal(state().submit(key, saved), false);
  assert.equal(state().submissions[key].length, 1);
  assert.equal(state().submissions[otherKey], undefined);
  await useStudentSubmissionStore.persist.rehydrate();
  assert.deepEqual(state().submissions[key][0].savedDashboard.runs[0].sourceSnapshot, {
    versionId: 'v1',
  });
  assert.deepEqual(state().drafts[otherKey].interpretation, '다른 학생');
});

test('report assistance references saved analyses without inventing numeric conclusions or changing the draft', () => {
  const context = {
    stage: 'submission',
    datasets: [{ name: '데이터 조회', rowCount: 1, columnCount: 2 }],
    report,
  };
  assert.equal(getMissionAssistantQuestions(context).length, 3);
  assert.match(buildMissionAssistantAnswer(context, '대시보드 결과 설명'), /1행 · 2열/);
  const review = buildMissionAssistantAnswer(context, '작성한 보고서 검토');
  assert.match(review, /분석 결과와 해석이 구분/);
  assert.doesNotMatch(review, /목업/);
  assert.match(buildMissionAssistantAnswer({ ...context, datasets: [] }, '보고서'), /저장/);
  assert.deepEqual(context.report, report);
});

test('report edits can be saved, cancelled and resubmitted without changing earlier submissions', async () => {
  useStudentSubmissionStore.setState({ drafts: {}, submissions: {}, edits: {}, revisions: {} });
  state().updateDraft(key, report);
  assert.equal(state().submit(key, saved), true);
  const first = structuredClone(state().submissions[key][0]);
  const revisedDashboard = structuredClone(saved);
  revisedDashboard.dashboard.title = '수정된 대시보드';
  assert.equal(state().beginEdit(key, revisedDashboard), true);
  state().updateDraft(key, { interpretation: '취소할 수정' });
  assert.equal(state().submit(key, revisedDashboard), false);
  await useStudentSubmissionStore.persist.rehydrate();
  assert.equal(state().edits[key].report.interpretation, '취소할 수정');
  assert.equal(state().cancelEdit(key), true);
  assert.deepEqual(state().submissions[key][0], first);
  assert.equal(state().revisions[key], undefined);
  assert.equal(state().updateDraft(key, { interpretation: '직접 변경' }), false);

  assert.equal(state().beginEdit(key, revisedDashboard), true);
  state().updateDraft(key, { interpretation: '  ' });
  assert.equal(state().saveEdit(key), false);
  state().updateDraft(key, { interpretation: '저장한 수정 보고서' });
  assert.equal(state().saveEdit(key), true);
  assert.equal(state().edits[key], undefined);
  assert.equal(state().submissions[key].length, 1);
  assert.deepEqual(state().submissions[key][0], first);
  await useStudentSubmissionStore.persist.rehydrate();
  assert.equal(state().revisions[key].report.interpretation, '저장한 수정 보고서');

  assert.equal(state().beginEdit(key), true);
  state().updateDraft(key, { interpretation: '추가 수정 취소' });
  assert.equal(state().cancelEdit(key), true);
  assert.equal(state().revisions[key].report.interpretation, '저장한 수정 보고서');
  assert.equal(state().submit(key, saved), true);
  assert.equal(state().submissions[key].length, 2);
  assert.equal(state().submissions[key][0].report.interpretation, '저장한 수정 보고서');
  assert.equal(state().submissions[key][0].savedDashboard.dashboard.title, '수정된 대시보드');
  assert.deepEqual(state().submissions[key][1], first);
  assert.equal(state().revisions[key], undefined);
  assert.equal(state().submit(key, saved), false);
  assert.equal(state().submissions[otherKey], undefined);
});

test('submission names use the dashboard heading, support older records and freeze the submitted name', () => {
  const dashboard = structuredClone(saved);
  dashboard.dashboard.widgets.unshift({
    id: 'heading1',
    type: 'heading',
    title: '제목',
    text: '  지역별 측정값\n비교 분석  ',
  });
  assert.equal(getSubmissionTitle({ savedDashboard: dashboard }), '지역별 측정값 비교 분석');
  assert.equal(getSubmissionTitle({ savedDashboard: saved }), '대시보드');
  assert.equal(getSubmissionTitle({}), '분석 보고서');
  assert.equal(
    getSubmissionTitle({ title: '확정 보고서명', savedDashboard: dashboard }),
    '확정 보고서명'
  );
  useStudentSubmissionStore.setState({ drafts: {}, submissions: {}, edits: {}, revisions: {} });
  state().updateDraft(key, report);
  assert.equal(state().submit(key, dashboard), true);
  dashboard.dashboard.widgets[0].text = '수정한 제목';
  assert.equal(state().submissions[key][0].title, '지역별 측정값 비교 분석');
  assert.equal(state().beginEdit(key, dashboard), true);
  assert.equal(state().saveEdit(key), true);
  assert.equal(state().submit(key, dashboard), true);
  assert.equal(state().submissions[key][0].title, '수정한 제목');
  assert.equal(state().submissions[key][1].title, '지역별 측정값 비교 분석');
});

test('submission entry requires current completed analysis and a valid saved dashboard, while submitted snapshots remain accessible', () => {
  const access = changes =>
    getSubmissionEntryAccess({
      savedDashboard: saved,
      completedRun: { id: saved.completedRunId },
      ...changes,
    });
  assert.equal(access({ completedRun: null }).allowed, false);
  assert.equal(access({ savedDashboard: null }).allowed, false);
  assert.equal(access({ completedRun: { id: 'new-analysis-run' } }).allowed, false);
  assert.equal(
    access({ savedDashboard: { ...saved, dashboard: { ...saved.dashboard, widgets: [] } } })
      .allowed,
    false
  );
  assert.equal(access({ savedDashboard: { ...saved, runs: [] } }).allowed, false);
  assert.equal(access({}).allowed, true);
  assert.equal(
    access({
      completedRun: null,
      savedDashboard: null,
      submitted: { id: 'historical-submission', savedDashboard: saved },
    }).allowed,
    true
  );
});

test('sharing decisions and explanations are required before submitting the report', () => {
  assert.match(getSubmissionError({ ...report, sharingDecision: '' }, saved), /공유 및 반출 범위/);
  assert.match(
    getSubmissionError({ ...report, sharingDecision: 'unknown' }, saved),
    /공유 및 반출 범위/
  );
  assert.match(getSubmissionError({ ...report, sharingReason: '  ' }, saved), /판단 사유/);
  for (const sharingDecision of ['public', 'internal', 'restricted'])
    assert.equal(getSubmissionError({ ...report, sharingDecision }, saved), '');
});

test('submission review states distinguish drafts, pending submissions and registered feedback', () => {
  const submission = { id: 'submitted', submittedAt: '2026-12-14T11:30:00Z' };
  assert.deepEqual(getSubmissionReviewState(null, { content: '기존 검토' }), {
    id: 'unsubmitted',
    label: '제출 전',
  });
  assert.deepEqual(getSubmissionReviewState(submission, null), {
    id: 'pending',
    label: '검토 대기',
  });
  assert.deepEqual(getSubmissionReviewState(submission, { content: '  ' }), {
    id: 'pending',
    label: '검토 대기',
  });
  assert.deepEqual(getSubmissionReviewState(submission, { content: '분석 결과를 확인했습니다.' }), {
    id: 'reviewed',
    label: '검토 완료',
  });
  assert.equal(formatSubmissionDate(submission.submittedAt), '2026.12.14 20:30');
  assert.equal(formatSubmissionDate(undefined), '—');
});

test('submitted evidence is cloned and cannot be mixed with a different dataset', () => {
  const scope = JSON.stringify(['artifact-student', 'mission']);
  const dashboard = structuredClone(saved);
  dashboard.datasetId = 'population';
  dashboard.runs[0].sourceSnapshot.datasetId = 'population';
  state().updateDraft(scope, { ...report, datasetId: 'population' });
  assert.equal(
    state().submit(scope, dashboard, { artifacts: { dataset: { id: 'other' } } }),
    false
  );
  const artifacts = {
    schemaVersion: 2,
    dataset: { id: 'population' },
    preprocessing: { history: [{ affected: 3 }] },
  };
  assert.equal(state().submit(scope, dashboard, { artifacts }), true);
  artifacts.preprocessing.history[0].affected = 99;
  assert.equal(state().submissions[scope][0].artifacts.preprocessing.history[0].affected, 3);
});
