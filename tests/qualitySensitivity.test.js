import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const storage = () => {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
  };
};

test('quality review integrates original-data sensitivity and uses into the five-step flow', async t => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    cacheDir: '/tmp/dasl-quality-test-cache',
  });
  try {
    const load = file => server.ssrLoadModule('/src/' + file);
    const { useStudentMissionStore: store } = await load('stores/useStudentMissionStore.js');
    const { runMissionProfiling } = await load(
      'pages/student/missions/profiling/missionProfiling.js'
    );
    const { getAnalysisReviewTarget } = await load(
      'pages/student/missions/profiling/missionReviewScope.js'
    );
    const { getQualityRegistrationReadiness, getQualityReviewEditor, hasPendingQualityDraft } =
      await load('pages/student/missions/profiling/missionReviewState.js');
    const { getDatasetProgress } = await load('pages/student/missions/shared/missionProgress.js');
    const { getPreprocessingSourceId } = await load(
      'pages/student/missions/preprocessing/missionPreprocessing.js'
    );
    const { getAnalysisDatasetReadiness } = await load(
      'pages/student/missions/analysis/analysisDatasetReadiness.js'
    );
    const { studentMissionStepDestinations } = await load('routes/studentMissionNavigation.js');
    const { missionSteps, getMissionCompletedSteps } = await load(
      'pages/student/missions/shared/missionUiConfig.js'
    );
    const { areSourceUsesAllowed } = await load(
      'pages/student/missions/profiling/missionSensitivity.js'
    );
    const dataset = {
      id: 'quality-dataset',
      name: '품질 데이터',
      active: true,
      currentVersionId: 'version',
      versions: [{ id: 'version', fileAssetId: 'file', columns: ['이름', '값'], rowCount: 2 }],
    };
    const run = {
      ...runMissionProfiling(
        dataset,
        ['이름', '값'],
        ['missing'],
        [
          ['이름', '값'],
          ['A', '1'],
          ['B', '2'],
        ]
      ),
      id: 'run',
    };
    const key = JSON.stringify(['student', 'mission', dataset.id]);
    store.getState().saveProfilingRun(key, run);
    const target = getAnalysisReviewTarget(run);
    const draft = {
      runId: run.id,
      ...target,
      judgment: 'none',
      notes: '누락된 값이 없고 분석할 수 있습니다.',
    };
    const issue = {
      id: 'issue',
      ...draft,
      versionId: run.versionId,
      sourceSensitivity: 'internal',
      sourceAllowedUses: ['internalAnalysis'],
    };
    await t.test('sensitivity and permitted uses are required before registration', () => {
      assert.equal(
        getQualityRegistrationReadiness({ result: run, draft, issues: [] }).field,
        'sourceSensitivity'
      );
      assert.equal(
        getQualityRegistrationReadiness({
          result: run,
          draft: { ...draft, sourceSensitivity: 'internal' },
          issues: [],
        }).field,
        'sourceAllowedUses'
      );
      assert.equal(
        getQualityRegistrationReadiness({ result: run, draft: issue, issues: [] }).canRegister,
        true
      );
      assert.equal(areSourceUsesAllowed('restricted', ['rawExport']), false);
      assert.equal(areSourceUsesAllowed('restricted', ['internalAnalysis']), true);
      assert.equal(hasPendingQualityDraft({ sourceAllowedUses: ['internalAnalysis'] }), true);
    });
    await t.test(
      'saving quality review permits preprocessing without a governance decision',
      () => {
        assert.equal(store.getState().addQualityIssue(key, issue), true);
        assert.equal(store.getState().completeProfilingReview(key, run.id), true);
        const progress = getDatasetProgress(dataset, 'student', 'mission', store.getState());
        assert.equal(progress.completedSteps, 1);
        assert.equal(progress.nextStep, '데이터 전처리');
        assert.equal(store.getState().governanceReviews[key], undefined);
      }
    );
    await t.test(
      'edit drafts do not change registered values; cancellation restores both fields',
      () => {
        assert.equal(store.getState().beginQualityIssueEdit(key, issue.id), true);
        const original = store.getState().qualityReviewDrafts[key];
        store.getState().saveQualityReviewDraft(key, {
          ...original,
          sourceSensitivity: 'public',
          sourceAllowedUses: ['externalPublication'],
        });
        assert.equal(store.getState().qualityIssues[key][0].sourceSensitivity, 'internal');
        assert.equal(
          getDatasetProgress(dataset, 'student', 'mission', store.getState()).completedSteps,
          0
        );
        store.getState().cancelQualityIssueEdit(key);
        store.getState().completeProfilingReview(key, run.id);
        const editor = getQualityReviewEditor({
          result: run,
          activeDraft: store.getState().qualityReviewDrafts[key],
          issues: store.getState().qualityIssues[key],
          readOnly: true,
        });
        assert.equal(editor.sourceSensitivity, 'internal');
        assert.deepEqual(editor.sourceAllowedUses, ['internalAnalysis']);
      }
    );
    await t.test('preprocessing completion unlocks analysis with five navigation steps', () => {
      const sourceId = getPreprocessingSourceId(dataset, key, store.getState());
      store.getState().savePreprocessingSession(key, { sourceId, operations: [], completed: true });
      assert.equal(
        getDatasetProgress(dataset, 'student', 'mission', store.getState()).completedSteps,
        2
      );
      assert.equal(
        getAnalysisDatasetReadiness(dataset, 'student', 'mission', store.getState()).allowed,
        true
      );
      assert.equal(missionSteps.length, 5);
      assert.equal(getMissionCompletedSteps(6), 5);
      assert.equal(getMissionCompletedSteps(3), 2);
      assert.equal(getMissionCompletedSteps(3, 5), 3);
      assert.deepEqual(studentMissionStepDestinations, [
        'profiling',
        'preprocessing',
        'analysis',
        'visualization',
        'submission',
      ]);
    });
  } finally {
    await server.close();
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
    delete globalThis.window;
  }
});
