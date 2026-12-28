import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { AxiosError } from 'axios';

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
  };
}

test('student dataset rows are complete, scoped and reusable across practice stages', async t => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    cacheDir: '/tmp/dasl-rows-test-cache',
  });
  let client;
  try {
    const load = file => server.ssrLoadModule(`/src/${file}`);
    const { default: api } = await load('api/axiosInstance.js');
    const { queryClient } = await load('lib/queryClient.js');
    client = queryClient;
    const { studentDatasetRowsQuery, studentDatasetRowsKey } = await load(
      'services/studentDatasetRows.js'
    );
    const { getStudentDatasetRows } = await load('api/studentMissionApi.js');
    const { useAuthStore } = await load('stores/useAuthStore.js');
    const { cacheStudentApiCatalog } = await load('services/studentApiCatalog.js');
    const { getMockDomain } = await load('services/mockDataRepository.js');
    const { loadDatasetTable } = await load('services/loadDatasetTable.js');
    const { runMissionProfiling } = await load(
      'pages/student/missions/profiling/missionProfiling.js'
    );
    useAuthStore.getState().setUser({ name: '행 조회 테스트', role: 'student' }, 'rows-test');
    const studentId = useAuthStore.getState().profile.userId;
    const missionId = 'mission-rows-test';
    const datasetId = 'dataset-rows-test';
    const columns = ['지역', '값'];
    let rows = Array.from({ length: 1003 }, (_, i) => [`지역-${i}`, String(i)]);
    let mode = 'success';
    const calls = [];
    const response = (config, data) => ({ config, data, status: 200, headers: {} });
    api.defaults.adapter = async config => {
      calls.push(config);
      if (config.url.endsWith('/preview'))
        return response(config, { columns, rows: [['미리보기 전용', '99999']] });
      if (config.url.endsWith('/shape'))
        return response(config, { row_count: rows.length, column_count: columns.length });
      assert.ok(config.url.endsWith('/rows'));
      const { offset, limit } = config.params;
      if (mode === 'fail-second' && offset > 0)
        throw new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, null, {
          status: 403,
          data: {},
          config,
        });
      if (mode === 'loop') return response(config, { rows: rows.slice(0, 1), next_offset: 0 });
      if (mode === 'short') return response(config, { rows: rows.slice(0, 1), next_offset: null });
      const end = offset + limit;
      return response(config, {
        rows: rows.slice(offset, end),
        next_offset: end < rows.length ? end : null,
      });
    };
    const seed = () =>
      cacheStudentApiCatalog(studentId, {
        missionId,
        datasets: [
          {
            id: datasetId,
            remote: true,
            name: '전체 원본',
            active: true,
            versions: [],
            currentVersionId: null,
          },
        ],
      });
    seed();

    await t.test(
      'request encodes the selected dataset ID, pagination and cancellation',
      async () => {
        const controller = new AbortController();
        await getStudentDatasetRows('id/with space', {
          offset: 12,
          limit: 25,
          signal: controller.signal,
        });
        const call = calls.at(-1);
        assert.equal(call.url, '/student/datasets/id%2Fwith%20space/rows');
        assert.deepEqual(call.params, { offset: 12, limit: 25 });
        assert.equal(call.signal, controller.signal);
        assert.equal(call.withCredentials, true);
      }
    );

    let source;
    await t.test('1000-row pages are combined once and exclude preview example rows', async () => {
      const before = calls.length;
      const options = studentDatasetRowsQuery(studentId, datasetId);
      const results = await Promise.all([client.fetchQuery(options), client.fetchQuery(options)]);
      source = results[0];
      assert.equal(results[0], results[1]);
      assert.equal(source.table.length, 1004);
      assert.deepEqual(source.table[0], columns);
      assert.deepEqual(source.table.at(-1), rows.at(-1));
      assert.equal(source.version.rowCount, 1003);
      assert.ok(!source.table.some(row => row[0] === '미리보기 전용'));
      assert.deepEqual(
        calls
          .slice(before)
          .filter(call => call.url.endsWith('/rows'))
          .map(call => call.params),
        [
          { offset: 0, limit: 1000 },
          { offset: 1000, limit: 1000 },
        ]
      );
      const cached = getMockDomain().studentApiCatalog[studentId].datasets[datasetId];
      assert.equal(cached.currentVersionId, source.version.id);
      assert.doesNotMatch(JSON.stringify(cached), /지역-1002|tableData/);
      const catalog = seed();
      assert.equal(catalog.datasets[datasetId].currentVersionId, source.version.id);
    });

    await t.test('profiling and downstream table loads share the same full source', async () => {
      const before = calls.length;
      const dataset = getMockDomain().studentApiCatalog[studentId].datasets[datasetId];
      assert.deepEqual(await loadDatasetTable(dataset), source.table);
      assert.equal(calls.length, before);
      const profile = runMissionProfiling(dataset, columns, ['missing'], source.table);
      assert.equal(profile.rowCount, 1003);
      assert.equal(profile.versionId, source.version.id);
    });

    await t.test(
      'partial failures are not cached as full data and retry starts at offset zero',
      async () => {
        client.removeQueries({ queryKey: studentDatasetRowsKey(studentId, datasetId) });
        mode = 'fail-second';
        const oldVersion =
          getMockDomain().studentApiCatalog[studentId].datasets[datasetId].currentVersionId;
        await assert.rejects(
          client.fetchQuery(studentDatasetRowsQuery(studentId, datasetId)),
          /Forbidden/
        );
        assert.equal(client.getQueryData(studentDatasetRowsKey(studentId, datasetId)), undefined);
        assert.equal(
          getMockDomain().studentApiCatalog[studentId].datasets[datasetId].currentVersionId,
          oldVersion
        );
        mode = 'success';
        const before = calls.length;
        await client.fetchQuery(studentDatasetRowsQuery(studentId, datasetId));
        assert.equal(calls.slice(before).find(call => call.url.endsWith('/rows')).params.offset, 0);
      }
    );

    await t.test(
      'invalid pagination and truncated sources fail instead of completing profiling',
      async () => {
        for (const failing of ['loop', 'short']) {
          client.removeQueries({ queryKey: studentDatasetRowsKey(studentId, datasetId) });
          mode = failing;
          await assert.rejects(client.fetchQuery(studentDatasetRowsQuery(studentId, datasetId)));
        }
        mode = 'success';
      }
    );

    await t.test(
      'changed rows receive a new version and old snapshots refuse substituted data',
      async () => {
        client.removeQueries({ queryKey: studentDatasetRowsKey(studentId, datasetId) });
        const oldDataset = getMockDomain().studentApiCatalog[studentId].datasets[datasetId];
        rows = [...rows];
        rows[0] = ['변경된 지역', '0'];
        const changed = await client.fetchQuery(studentDatasetRowsQuery(studentId, datasetId));
        assert.notEqual(changed.version.id, oldDataset.currentVersionId);
        await assert.rejects(loadDatasetTable(oldDataset), /원본 데이터가 변경/);
      }
    );

    await t.test('accounts never share full row query keys', () => {
      assert.equal(
        client.getQueryData(studentDatasetRowsKey('other-student', datasetId)),
        undefined
      );
    });
  } finally {
    client?.clear();
    await server.close();
    delete globalThis.window;
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});
