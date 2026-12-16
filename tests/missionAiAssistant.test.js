import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMissionAssistantScope,
  getMissionAssistantQuestions,
  buildMissionAssistantAnswer,
} from '../src/services/missionAiAssistantMock.js';

const context = {
  studentId: 'student1',
  missionId: 'mission1',
  stage: 'analysis',
  datasets: [
    {
      id: 'a',
      name: '선택한 인구 데이터',
      versionId: 'v1',
      fingerprint: 'processed-v1',
      rowCount: 90,
      columnCount: 2,
      columns: ['지역', '인구'],
    },
    {
      id: 'b',
      name: '선택한 시설 데이터',
      versionId: 'v1',
      fingerprint: 'processed-v1',
      rowCount: 148,
      columnCount: 2,
      columns: ['지역', '시설 수'],
    },
  ],
};

test('assistant scopes isolate students, missions, stages and source revisions without depending on preview or source order', () => {
  const scope = getMissionAssistantScope(context);
  for (const patch of [
    { studentId: 'student2' },
    { missionId: 'mission2' },
    { stage: 'submission' },
    { datasets: [{ ...context.datasets[0], fingerprint: 'processed-v2' }, context.datasets[1]] },
  ])
    assert.notEqual(getMissionAssistantScope({ ...context, ...patch }), scope);
  assert.equal(getMissionAssistantScope({ ...context, previewDatasetId: 'another' }), scope);
  assert.equal(
    getMissionAssistantScope({ ...context, datasets: [...context.datasets].reverse() }),
    scope
  );
});

test('mock suggestions and guidance use selected metadata, reflect removed group restrictions and avoid invented statistics', () => {
  assert.equal(getMissionAssistantQuestions(context).length, 3);
  assert.match(getMissionAssistantQuestions({ ...context, stage: 'analysis' })[0], /구조/);
  const structure = buildMissionAssistantAnswer(context, '선택한 데이터의 구조');
  assert.match(structure, /선택한 인구 데이터: 90행 · 2열/);
  assert.match(structure, /선택한 시설 데이터: 148행 · 2열/);
  assert.match(
    buildMissionAssistantAnswer({ ...context, datasets: [] }, '연계'),
    /선택되지 않았어요/
  );
  assert.match(buildMissionAssistantAnswer(context, '표시 제한'), /제한을 적용하지/);
  assert.match(buildMissionAssistantAnswer(context, '집계 방법'), /COUNT DISTINCT/);
  assert.match(
    buildMissionAssistantAnswer({ ...context, stage: 'analysis' }, '분석 시작'),
    /실제 수치는/
  );
  assert.match(buildMissionAssistantAnswer(context, '기타 질문'), /분석 대상/);
});

const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
const { useMissionAssistantStore } = await import('../src/stores/useMissionAssistantStore.js');
const state = () => useMissionAssistantStore.getState();

test('pending questions cannot duplicate or reset, and late mock answers stay in their original conversation', async () => {
  const scope = getMissionAssistantScope(context);
  const other = getMissionAssistantScope({ ...context, studentId: 'other' });
  let finish;
  let captured;
  const snapshot = structuredClone(context);
  state().setDraft(scope, '연결 기준');
  const pending = state().ask(scope, snapshot, ' 연결 기준 ', async capturedContext => {
    captured = capturedContext;
    return new Promise(resolve => {
      finish = resolve;
    });
  });
  snapshot.datasets[0].name = '수정된 메타데이터';
  assert.equal(captured.datasets[0].name, context.datasets[0].name);
  assert.equal(state().conversations[scope].pendingQuestion, '연결 기준');
  assert.equal(await state().ask(scope, context, '두 번째 요청'), false);
  assert.equal(state().resetConversation(scope), false);
  state().setDraft(other, '다른 학생의 질문');
  const persisted = JSON.parse(storage.get('dasl.missionAssistant')).state;
  assert.equal(persisted.conversations[scope].pendingQuestion, '');
  assert.equal(persisted.conversations[scope].draft, '연결 기준');
  finish('목업 연결 안내');
  assert.equal(await pending, true);
  assert.deepEqual(
    state().conversations[scope].messages.map(message => message.role),
    ['user', 'assistant']
  );
  assert.equal(state().conversations[scope].messages[1].content, '목업 연결 안내');
  assert.equal(state().conversations[other].messages.length, 0);
  assert.equal(state().conversations[other].draft, '다른 학생의 질문');
  await useMissionAssistantStore.persist.rehydrate();
  assert.equal(state().conversations[scope].messages.length, 2);
  assert.equal(state().resetConversation(scope), true);
  assert.equal(state().conversations[scope].messages.length, 0);
  assert.equal(state().conversations[other].draft, '다른 학생의 질문');
});

test('mock failures restore the draft and can be retried without saving an incomplete exchange', async () => {
  const scope = getMissionAssistantScope({ ...context, missionId: 'failure' });
  assert.equal(await state().ask(scope, context, '   '), false);
  assert.equal(await state().ask(scope, context, 'x'.repeat(4001)), false);
  assert.equal(
    await state().ask(scope, context, '질문', async () => {
      throw new Error('mock failure');
    }),
    false
  );
  assert.equal(state().conversations[scope].draft, '질문');
  assert.equal(state().conversations[scope].messages.length, 0);
  assert.match(state().conversations[scope].error, /다시 보내/);
  assert.equal(await state().ask(scope, context, '질문', async () => '목업 응답'), true);
  assert.equal(state().conversations[scope].messages.length, 2);
  assert.equal(state().conversations[scope].error, '');
});

test('every learning stage has relevant guidance and governance retains its own security advice', async () => {
  const { missionAssistantStageGuides } = await import('../src/services/missionAiAssistantMock.js');
  for (const stage of [
    'profiling',
    'governance',
    'preprocessing',
    'analysis',
    'visualization',
    'submission',
  ]) {
    const stageContext = { ...context, stage };
    assert.equal(getMissionAssistantQuestions(stageContext).length, 3);
    assert.ok(
      buildMissionAssistantAnswer(stageContext, getMissionAssistantQuestions(stageContext)[0])
        .length > 30
    );
    if (missionAssistantStageGuides[stage]) {
      assert.ok(missionAssistantStageGuides[stage].title);
      assert.match(buildMissionAssistantAnswer(stageContext, '검토'), /직접|확인|작성/);
    }
  }
  const governance = buildMissionAssistantAnswer(
    { ...context, stage: 'governance' },
    '민감 정보 보안 기준'
  );
  assert.match(governance, /식별 가능성과 민감도/);
  assert.doesNotMatch(governance, /제한을 적용하지/);
});

test('dashboard context uses recorded prepared sources and deduplicates matching revisions', async () => {
  const { getMissionAssistantDatasetsFromRuns } =
    await import('../src/services/missionAiAssistantMock.js');
  const run = {
    sourceSnapshot: {
      datasetId: 'a',
      datasetName: '전처리 데이터',
      versionId: 'v1',
      fingerprint: 'prepared',
      preparedRowCount: 42,
      columns: ['지역', '인구'],
    },
  };
  const datasets = getMissionAssistantDatasetsFromRuns([{}, run, run]);
  assert.equal(datasets.length, 1);
  assert.equal(datasets[0].rowCount, 42);
  assert.equal(datasets[0].columnCount, 2);
  assert.equal(datasets[0].fingerprint, 'prepared');
  assert.deepEqual(getMissionAssistantDatasetsFromRuns(), []);
  assert.equal(
    getMissionAssistantDatasetsFromRuns([
      run,
      { sourceSnapshot: { ...run.sourceSnapshot, fingerprint: 'revised' } },
    ]).length,
    2
  );
});
