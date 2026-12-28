import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { createServer } from 'vite';

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}

test('student mission API integration preserves server data, account isolation and local checkpoints', async t => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity } },
  });
  try {
    const load = path => server.ssrLoadModule(`/src/${path}`);
    const { default: api } = await load('api/axiosInstance.js');
    const requests = await load('api/studentMissionApi.js');
    const hooks = await load('hooks/useStudentMissionApi.js');
    const { useAuthStore } = await load('stores/useAuthStore.js');
    const { getMockDomain, replaceMockDomain, validateMockDomain } = await load(
      'services/mockDataRepository.js'
    );
    const missionId = '31c547fc-6dba-442d-8c36-2405fcfe5555';
    const datasetId = '06cf7c16-9998-4dfa-a523-f40877618aca';
    const summaries = [
      {
        id: missionId,
        name: '서버 인구 분석',
        professor_name: '담당 교수',
        dataset_count: 1,
        completed_steps: 2,
        has_completed: true,
        is_in_progress: true,
      },
    ];
    const detail = {
      name: '서버 인구 분석',
      professor_name: '담당 교수',
      description: '서버에서 등록한 실습 배경 및 역할',
      goals: [{ name: '비교 기준', description: '서버에서 등록한 목표 설명' }],
    };
    const datasets = [{ id: datasetId, name: '등록된 인구 데이터', description: null }];
    const preview = {
      columns: ['이름', '값', '비고'],
      rows: [
        ['첫 행', '0', null],
        ['<script>안전</script>', '12', '확인 필요'],
      ],
    };
    let shape = { row_count: 1200000, column_count: 24 };
    let failShape = false;
    let failList = false;
    const calls = [];
    const response = (config, data, status = 200) => ({ config, data, status, headers: {} });
    api.defaults.adapter = async config => {
      calls.push(config);
      assert.equal(config.method, 'get');
      assert.equal(config.withCredentials, true);
      if (config.url === '/student/missions' && failList)
        throw new AxiosError(
          'Forbidden',
          'ERR_BAD_REQUEST',
          config,
          null,
          response(config, { detail: '미션 조회 권한이 없습니다.' }, 403)
        );
      if (config.url === '/student/missions') return response(config, summaries);
      if (config.url.endsWith('/datasets')) return response(config, datasets);
      if (config.url.endsWith('/preview')) return response(config, preview);
      if (config.url.endsWith('/shape')) {
        if (failShape)
          throw new AxiosError(
            'Forbidden',
            'ERR_BAD_REQUEST',
            config,
            null,
            response(config, { detail: '행·열 개수 조회 권한이 없습니다.' }, 403)
          );
        return response(config, shape);
      }
      return response(config, detail);
    };

    await t.test('all five GET requests encode IDs and support cancellation', async () => {
      const controller = new AbortController();
      assert.deepEqual(await requests.getStudentMissions({ signal: controller.signal }), summaries);
      await requests.getStudentMission('id/space here', { signal: controller.signal });
      await requests.getStudentMissionDatasets('id/space here', { signal: controller.signal });
      assert.deepEqual(
        await requests.getStudentDatasetPreview('id/space here', { signal: controller.signal }),
        preview
      );
      assert.deepEqual(
        await requests.getStudentDatasetShape('id/space here', { signal: controller.signal }),
        shape
      );
      assert.deepEqual(
        calls.map(call => call.url),
        [
          '/student/missions',
          '/student/missions/id%2Fspace%20here',
          '/student/missions/id%2Fspace%20here/datasets',
          '/student/datasets/id%2Fspace%20here/preview',
          '/student/datasets/id%2Fspace%20here/shape',
        ]
      );
      assert.ok(calls.every(call => call.signal === controller.signal));
    });

    await t.test(
      'a server student can reuse a seeded professor login ID without changing the old role',
      () => {
        const originalProfessor = getMockDomain().users.find(
          user => user.username === 'professor01'
        );
        useAuthStore.getState().setUser({ role: 'student', name: '서버 학생' }, 'professor01');
        const data = getMockDomain();
        const retained = data.users.find(user => user.id === originalProfessor.id);
        assert.equal(retained.role, 'professor');
        assert.notEqual(retained.username, 'professor01');
        assert.equal(useAuthStore.getState().role, 'student');
        assert.notEqual(useAuthStore.getState().profile.userId, originalProfessor.id);
        assert.equal(validateMockDomain(data), true);
      }
    );

    const studentId = useAuthStore.getState().profile.userId;
    await t.test(
      'shape uses server totals, shares cached requests, and handles zero and retry',
      async () => {
        const { MissionSourceShapeContent } = await load(
          'pages/student/missions/shared/MissionSourceShape.jsx'
        );
        const renderShape = query =>
          renderToStaticMarkup(createElement(MissionSourceShapeContent, { query }));
        const countShapeRequests = () => calls.filter(call => call.url.endsWith('/shape')).length;
        const before = countShapeRequests();
        const options = hooks.studentMissionQueries.shape(studentId, datasetId);
        const results = await Promise.all([client.fetchQuery(options), client.fetchQuery(options)]);
        assert.deepEqual(results, [shape, shape]);
        assert.match(renderShape({ data: results[0] }), /1,200,000행/);
        assert.match(renderShape({ data: results[0] }), /24열/);
        assert.match(renderShape({ isPending: true }), /불러오고 있습니다/);
        assert.doesNotMatch(renderShape({ isPending: true }), /전체 0/);
        assert.match(renderShape({ isError: true, refetch() {} }), /다시 시도/);
        await client.fetchQuery(options);
        assert.equal(countShapeRequests(), before + 1);
        client.removeQueries({ queryKey: options.queryKey });
        failShape = true;
        await assert.rejects(client.fetchQuery(options), /Forbidden/);
        assert.equal(client.getQueryData(options.queryKey), undefined);
        failShape = false;
        shape = { row_count: 0, column_count: 0 };
        const empty = await client.fetchQuery(options);
        assert.deepEqual(empty, { row_count: 0, column_count: 0 });
        assert.match(renderShape({ data: empty }), /전체 0행/);
        assert.match(renderShape({ data: empty }), /0열/);
        assert.equal(
          client.getQueryData(hooks.studentMissionQueryKeys.preview(studentId, datasetId)),
          undefined
        );
        shape = { row_count: 1200000, column_count: 24 };
      }
    );
    await t.test(
      'totals appear below original data, without appearing in selection cards or previews',
      async () => {
        const { default: MissionSourceData } = await load(
          'pages/student/missions/shared/MissionSourceData.jsx'
        );
        const { default: MissionDatasetSelectionCard } = await load(
          'pages/student/missions/dataset/MissionDatasetSelectionCard.jsx'
        );
        const { StudentDatasetPreviewContent } = await load(
          'pages/student/missions/dataset/StudentDatasetApiPreview.jsx'
        );
        const localDataset = { id: datasetId, name: '저장된 원본', remote: false };
        const original = renderToStaticMarkup(
          createElement(MissionSourceData, {
            dataset: localDataset,
            datasetName: localDataset.name,
            source: preview,
          })
        );
        assert.ok(original.indexOf('<footer') > original.indexOf('</table>'));
        assert.match(original, /전체 2행/);
        assert.match(original, /3열/);
        const before = calls.length;
        const card = renderToStaticMarkup(
          createElement(MissionDatasetSelectionCard, {
            dataset: { ...localDataset, remote: true },
            id: 'dataset-choice',
            selected: false,
            selectable: true,
          })
        );
        const previewMarkup = renderToStaticMarkup(
          createElement(StudentDatasetPreviewContent, {
            dataset: { ...localDataset, remote: true },
            preview,
          })
        );
        assert.doesNotMatch(card, /전체 .*행|행·열 개수/);
        assert.doesNotMatch(previewMarkup, /<footer|행·열 개수/);
        assert.equal(calls.length, before);
      }
    );
    await t.test(
      'queries map server progress, goals and datasets without substituting mock records',
      async () => {
        await client.fetchQuery(hooks.studentMissionQueries.list(studentId));
        await Promise.all([
          client.fetchQuery(hooks.studentMissionQueries.detail(studentId, missionId)),
          client.fetchQuery(hooks.studentMissionQueries.datasets(studentId, missionId)),
        ]);
        const list = client.getQueryData(hooks.studentMissionQueryKeys.list(studentId));
        assert.equal(list.length, 1);
        assert.equal(list[0].id, missionId);
        assert.equal(list[0].completedSteps, 1);
        assert.equal(list[0].hasSubmissionHistory, true);
        const cached = getMockDomain().studentApiCatalog[studentId];
        assert.equal(cached.missions[missionId].overview.background, detail.description);
        assert.equal(
          cached.missions[missionId].overview.instructions[0].description,
          detail.goals[0].description
        );
        assert.deepEqual(cached.missions[missionId].datasetIds, [datasetId]);
        assert.deepEqual(cached.datasets[datasetId].versions, []);
        assert.equal(cached.datasets[datasetId].currentVersionId, null);
        assert.equal(cached.datasets[datasetId].remote, true);
        assert.equal(cached.datasets[datasetId].description, '');
        assert.ok(!getMockDomain().datasets.some(dataset => dataset.id === datasetId));
      }
    );

    await t.test(
      'API overview never inherits examples, while legacy professor work remains available',
      async () => {
        const { getMissionOverview } = await load(
          'pages/student/missions/overview/studentMissionOverviewData.js'
        );
        const { getStudentPracticeMission, getStudentPracticeDatasets } = await load(
          'pages/student/missions/shared/studentMissionCatalog.js'
        );
        const { createMockDomain, mockFileContents } = await load('mocks/mockData.js');
        const { mergePracticeWorkMocks } = await load('mocks/practiceWorkMockData.js');
        const { getProfessorPracticeRows } = await load(
          'pages/professor/students/progress/practiceProgress.js'
        );
        const { getPracticeInspection } = await load(
          'pages/professor/students/progress/practiceInspection.js'
        );
        const id = 'chuncheon-population';
        const emptyOverview = getMissionOverview({ id, source: 'api' });
        assert.equal(emptyOverview.background, '');
        assert.deepEqual(emptyOverview.goals, []);
        assert.deepEqual(emptyOverview.instructions, []);
        const fixture = mergePracticeWorkMocks({ data: createMockDomain() }, mockFileContents).data;
        const legacy = getStudentPracticeMission(fixture, id, 'legacy-student');
        assert.match(legacy.overview.background, /춘천시/);
        assert.deepEqual(
          getStudentPracticeDatasets(fixture, 'legacy-student', legacy).map(dataset => dataset.id),
          ['population', 'districts', 'households', 'facilities'].filter(id =>
            fixture.datasets.some(dataset => dataset.id === id && dataset.active)
          )
        );
        const remote = {
          id,
          source: 'api',
          title: '서버 미션',
          datasetIds: [],
          overview: { background: '서버 배경', goals: [] },
        };
        const scoped = {
          ...fixture,
          studentApiCatalog: { [studentId]: { missions: { [id]: remote }, datasets: {} } },
        };
        assert.deepEqual(getStudentPracticeMission(scoped, id, studentId), remote);
        assert.deepEqual(getStudentPracticeDatasets(scoped, studentId, remote), []);
        assert.equal(getMissionOverview(remote).background, '서버 배경');
        const actor = { role: 'professor', account: 'professor01' };
        const rows = getProfessorPracticeRows(fixture, actor);
        assert.ok(rows.length > 0);
        const submitted = rows.find(row => ['submitted', 'reviewed'].includes(row.status));
        assert.ok(submitted);
        const inspection = getPracticeInspection(
          fixture,
          actor,
          submitted.student.id,
          submitted.mission.id
        );
        assert.ok(inspection);
        assert.ok(inspection.datasets.length > 0);
        assert.ok(inspection.submissions.length > 0);
      }
    );

    await t.test(
      'API UUID selections save and restore even with an empty old professor catalog',
      async () => {
        const { useStudentMissionStore } = await load('stores/useStudentMissionStore.js');
        const { saveStudentPracticeCheckpoint, restoreStudentPracticeCheckpoint } = await load(
          'services/studentPracticeCheckpoint.js'
        );
        replaceMockDomain({ ...getMockDomain(), professorMissions: [] });
        useStudentMissionStore.setState({
          datasetSelections: { [studentId]: { [missionId]: datasetId } },
        });
        saveStudentPracticeCheckpoint(missionId, 'dataset');
        const key = JSON.stringify([studentId, missionId]);
        assert.equal(
          getMockDomain().studentPracticeSnapshots[key].work.missionState.datasetSelections[
            studentId
          ][missionId],
          datasetId
        );
        useStudentMissionStore.setState({ datasetSelections: {} });
        restoreStudentPracticeCheckpoint(missionId);
        assert.equal(
          useStudentMissionStore.getState().datasetSelections[studentId][missionId],
          datasetId
        );
      }
    );

    await t.test(
      'preview renders null, zero and escaped text without registering rows as a full source',
      async () => {
        const data = await client.fetchQuery(
          hooks.studentMissionQueries.preview(studentId, datasetId)
        );
        const { StudentDatasetPreviewContent } = await load(
          'pages/student/missions/dataset/StudentDatasetApiPreview.jsx'
        );
        const markup = renderToStaticMarkup(
          createElement(StudentDatasetPreviewContent, {
            dataset: { id: datasetId, name: datasets[0].name },
            preview: data,
          })
        );
        assert.equal((markup.match(/<th scope="row"/g) ?? []).length, preview.rows.length);
        assert.match(markup, /최대 50개 행/);
        assert.match(markup, /빈 값/);
        assert.match(markup, />0<\/td>/);
        assert.match(markup, /&lt;script&gt;/);
        assert.doesNotMatch(markup, /<script>/);
        const { loadDatasetTable } = await load('services/loadDatasetTable.js');
        let originalReads = 0;
        await assert.rejects(
          loadDatasetTable(getMockDomain().studentApiCatalog[studentId].datasets[datasetId], {
            readFile: () => {
              originalReads++;
            },
          }),
          /원본 데이터가 아직 준비/
        );
        assert.equal(originalReads, 0);
        assert.doesNotMatch(JSON.stringify(getMockDomain().studentApiCatalog), /첫 행/);
      }
    );

    await t.test(
      'permission errors remain errors and can be retried rather than showing old mock missions',
      async () => {
        client.removeQueries({ queryKey: hooks.studentMissionQueryKeys.list(studentId) });
        failList = true;
        await assert.rejects(
          client.fetchQuery(hooks.studentMissionQueries.list(studentId)),
          /Forbidden/
        );
        assert.equal(
          client.getQueryState(hooks.studentMissionQueryKeys.list(studentId)).status,
          'error'
        );
        assert.equal(client.getQueryData(hooks.studentMissionQueryKeys.list(studentId)), undefined);
        failList = false;
        const retry = await client.fetchQuery(hooks.studentMissionQueries.list(studentId));
        assert.equal(retry[0].id, missionId);
      }
    );

    await t.test(
      'switching students does not reuse the previous account query or checkpoint',
      () => {
        useAuthStore.getState().setUser({ role: 'student', name: '다른 학생' }, 'second-student');
        const otherId = useAuthStore.getState().profile.userId;
        assert.notEqual(studentId, otherId);
        assert.equal(client.getQueryData(hooks.studentMissionQueryKeys.list(otherId)), undefined);
        assert.equal(
          client.getQueryData(hooks.studentMissionQueryKeys.preview(otherId, datasetId)),
          undefined
        );
        assert.equal(
          client.getQueryData(hooks.studentMissionQueryKeys.shape(otherId, datasetId)),
          undefined
        );
        assert.equal(
          getMockDomain().studentPracticeSnapshots[JSON.stringify([otherId, missionId])],
          undefined
        );
      }
    );
  } finally {
    client.clear();
    await server.close();
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
    delete globalThis.window;
  }
});
