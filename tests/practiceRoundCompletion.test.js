import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('finishing practice archives results before resetting only that mission and survives reload', async () => {
  const createStorage = () => {
    const values = new Map();
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key),
    };
  };
  globalThis.sessionStorage = createStorage();
  globalThis.localStorage = createStorage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  });
  try {
    const load = path => server.ssrLoadModule(`/src/${path}`);
    const { getMockDomain, replaceMockDomain, mockDomainKey } = await load(
      'services/mockDataRepository.js'
    );
    const { useAuthStore } = await load('stores/useAuthStore.js');
    const { useStudentRoundSelectionStore } = await load('stores/useStudentRoundSelectionStore.js');
    const {
      finishStudentPracticeRound,
      submitAndFinishStudentPracticeRound,
      restoreStudentPracticeCheckpoint,
    } = await load('services/studentPracticeCheckpoint.js');
    const { getArchivedStudentResults } = await load(
      'pages/student/missions/rounds/missionRounds.js'
    );
    const { getProfessorSubmissionDetail } = await load(
      'pages/professor/students/progress/practiceSubmissions.js'
    );
    const stores = {};
    for (const [name, module, exported] of [
      ['missionState', 'useStudentMissionStore', 'useStudentMissionStore'],
      ['analysisState', 'useStudentAnalysisStore', 'useStudentAnalysisStore'],
      ['dashboardState', 'useStudentDashboardStore', 'useStudentDashboardStore'],
      ['submissionState', 'useStudentSubmissionStore', 'useStudentSubmissionStore'],
    ])
      stores[name] = (await load(`stores/${module}.js`))[exported];
    const data = structuredClone(getMockDomain());
    const { managementMissions } = await load('pages/professor/missions/missionManagementData.js');
    data.professorMissions ??= structuredClone(managementMissions);
    const student = data.users.find(user => user.role === 'student' && user.status === 'active');
    const mission = data.professorMissions[0];
    const missionId = mission.id;
    const key = JSON.stringify([student.id, missionId]);
    const otherKey = JSON.stringify(['someone-else', missionId]);
    const datasetId = data.datasets[0].id;
    const submitted = {
      id: 'finished-submission',
      submittedAt: '2026-12-16T01:00:00Z',
      report: { interpretation: '보관할 최종 보고서' },
    };
    const review = {
      submittedAt: submitted.submittedAt,
      professorAccount: mission.ownerAccount,
      content: '보관할 피드백',
    };
    const work = {
      missionState: {
        datasetSelections: { [student.id]: { [missionId]: datasetId, unrelated: 'keep' } },
      },
      analysisState: { runs: { [key]: [{ id: 'run' }], [otherKey]: [{ id: 'keep' }] } },
      dashboardState: {
        saved: { [key]: { dashboard: { title: '분석 결과' } }, [otherKey]: { title: 'keep' } },
      },
      submissionState: {
        submissions: { [key]: [submitted], [otherKey]: [{ id: 'keep' }] },
        drafts: { [key]: submitted.report },
        edits: {},
        revisions: {},
      },
    };
    for (const [name, store] of Object.entries(stores)) store.setState(work[name]);
    useAuthStore.setState({
      isLoggedIn: true,
      role: 'student',
      profile: { username: student.username, userId: student.id },
    });
    data.studentPracticeRounds = {
      ...data.studentPracticeRounds,
      [key]: { currentNumber: 1, startedAt: null, history: [] },
    };
    data.studentPracticeSnapshots = {
      ...data.studentPracticeSnapshots,
      [key]: {
        studentId: student.id,
        missionId,
        progress: { status: 'submitted', completedSteps: 6, submittedAt: submitted.submittedAt },
        work,
      },
    };
    data.practiceReviews = { ...data.practiceReviews, [key]: review };
    replaceMockDomain(data);
    useStudentRoundSelectionStore.getState().selectRound(student.id, missionId, 1);
    if (data.practiceWorkResets?.[key])
      sessionStorage.setItem(`dasl.practiceReset:${key}`, data.practiceWorkResets[key]);

    // A failed archive write must leave the current round and live work intact.
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = (name, value) => {
      if (name === mockDomainKey) throw new Error('저장 실패');
      originalSetItem(name, value);
    };
    assert.throws(() => finishStudentPracticeRound(missionId, 1), /저장 실패/);
    assert.equal(getMockDomain().studentPracticeRounds[key].currentNumber, 1);
    assert.deepEqual(stores.submissionState.getState().submissions[key], [submitted]);
    localStorage.setItem = originalSetItem;

    finishStudentPracticeRound(missionId, 1);
    const finished = getMockDomain();
    const round = finished.studentPracticeRounds[key];
    assert.equal(round.currentNumber, 2);
    assert.equal(round.history.length, 1);
    assert.equal(
      round.history[0].submission.report.interpretation,
      submitted.report.interpretation
    );
    assert.equal(round.history[0].review.content, review.content);
    assert.equal(finished.studentPracticeSnapshots[key].progress.status, 'notStarted');
    assert.equal(finished.studentPracticeSnapshots[key].progress.completedSteps, 0);
    assert.equal(
      stores.missionState.getState().datasetSelections[student.id][missionId],
      undefined
    );
    assert.equal(stores.missionState.getState().datasetSelections[student.id].unrelated, 'keep');
    for (const [name, field] of [
      ['analysisState', 'runs'],
      ['dashboardState', 'saved'],
      ['submissionState', 'submissions'],
    ]) {
      assert.equal(stores[name].getState()[field][key], undefined);
      assert.deepEqual(stores[name].getState()[field][otherKey], work[name][field][otherKey]);
    }
    assert.equal(stores.submissionState.getState().drafts[key], undefined);
    assert.equal(useStudentRoundSelectionStore.getState().selections[key], 2);
    assert.equal(
      getArchivedStudentResults(finished, student.id).find(item => item.id === missionId)
        .roundNumber,
      1
    );
    const detail = getProfessorSubmissionDetail(
      finished,
      { role: 'professor', account: mission.ownerAccount },
      student.id,
      missionId,
      { roundNumber: 1 }
    );
    assert.equal(detail.submission.report.interpretation, submitted.report.interpretation);
    assert.equal(detail.row.feedback, review.content);

    assert.throws(() => finishStudentPracticeRound(missionId, 1), /회차가 변경/);
    assert.throws(() => finishStudentPracticeRound(missionId, 2), /제출한 후/);
    assert.equal(getMockDomain().studentPracticeRounds[key].history.length, 1);
    // A tab with stale work restores the persisted empty next round on reload.
    stores.submissionState.setState(work.submissionState);
    sessionStorage.removeItem(`dasl.practiceReset:${key}`);
    restoreStudentPracticeCheckpoint(missionId);
    assert.equal(stores.submissionState.getState().submissions[key], undefined);
    assert.equal(getMockDomain().studentPracticeRounds[key].history.length, 1);

    // The combined action persists the submission and ends its round in one write.
    const savedDashboard = {
      datasetId,
      dashboard: { widgets: [{ id: 'heading', type: 'heading', text: '두 번째 보고서' }] },
      runs: [],
    };
    assert.throws(
      () => submitAndFinishStudentPracticeRound(missionId, 2, { savedDashboard }),
      /필수 항목/
    );
    const report = {
      datasetId,
      interpretation: '새 분석 결과',
      implications: '새 시사점',
      sharingDecision: 'internal',
      sharingReason: '내부 활용',
    };
    stores.submissionState.setState({
      drafts: { ...stores.submissionState.getState().drafts, [key]: report },
    });
    stores.dashboardState.setState({
      saved: { ...stores.dashboardState.getState().saved, [key]: savedDashboard },
    });
    const candidate = {
      savedDashboard,
      artifacts: { schemaVersion: 2, dataset: { id: datasetId } },
    };
    localStorage.setItem = (name, value) => {
      if (name === mockDomainKey) throw new Error('저장 실패');
      originalSetItem(name, value);
    };
    assert.throws(() => submitAndFinishStudentPracticeRound(missionId, 2, candidate), /저장 실패/);
    assert.deepEqual(stores.submissionState.getState().drafts[key], report);
    assert.equal(stores.submissionState.getState().submissions[key], undefined);
    assert.equal(getMockDomain().studentPracticeRounds[key].currentNumber, 2);
    assert.equal(getMockDomain().studentPracticeRounds[key].history.length, 1);
    localStorage.setItem = originalSetItem;
    submitAndFinishStudentPracticeRound(missionId, 2, candidate);
    const completed = getMockDomain().studentPracticeRounds[key];
    assert.equal(completed.currentNumber, 3);
    assert.deepEqual(
      completed.history.map(item => item.number),
      [2, 1]
    );
    assert.deepEqual(completed.history[0].submission.report, report);
    assert.deepEqual(completed.history[0].submission.savedDashboard, savedDashboard);
    assert.deepEqual(completed.history[0].submission.artifacts, candidate.artifacts);
    assert.equal(completed.history[1].review.content, review.content);
    assert.equal(stores.submissionState.getState().drafts[key], undefined);
    assert.equal(stores.submissionState.getState().submissions[key], undefined);
    assert.equal(getMockDomain().studentPracticeSnapshots[key].progress.completedSteps, 0);
  } finally {
    await server.close();
  }
});
