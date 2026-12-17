import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

test('dataset updates keep the existing file unless a replacement is supplied', async t => {
  const storage = () => {
    const values = new Map();
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key),
    };
  };
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  });
  try {
    const { default: api } = await server.ssrLoadModule('/src/api/axiosInstance.js');
    const { updateDataset, createDataset, downloadDataset, getDatasetPreview, getDatasetMissions } =
      await server.ssrLoadModule('/src/api/datasetApi.js');
    const values = { name: '춘천시 인구 현황', source: '춘천시', description: '수정한 설명' };
    const content = '\uFEFF지역,인구\r\n신북읍,1518';
    const original = new Blob([content], { type: 'text/csv' });
    const response = (config, data) => ({ config, data, status: 200, headers: {} });

    await t.test('mission usage requests preserve names and public/private states', async () => {
      const controller = new AbortController();
      const missions = [
        { name: '인구 분석', is_active: true },
        { name: '복지 분석', is_active: false },
      ];
      api.defaults.adapter = async config => {
        assert.equal(config.url, '/professor/datasets/id%2Fwith%20space/missions');
        assert.equal(config.method, 'get');
        assert.equal(config.signal, controller.signal);
        assert.equal(config.withCredentials, true);
        return response(config, missions);
      };
      assert.deepEqual(
        await getDatasetMissions('id/with space', { signal: controller.signal }),
        missions
      );
    });

    await t.test('mission usage shows real API values, empty lists and retry states', async () => {
      const { DatasetApiMissions } = await server.ssrLoadModule(
        '/src/pages/admin/datasets/DatasetMissions.jsx'
      );
      const { datasetQueryKeys } = await server.ssrLoadModule('/src/hooks/useDatasets.js');
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity } },
      });
      const key = datasetQueryKeys.missions('target');
      const render = () =>
        renderToString(
          createElement(
            QueryClientProvider,
            { client },
            createElement(DatasetApiMissions, { datasetId: 'target' })
          )
        );
      try {
        assert.match(render(), /불러오고 있습니다/);
        client.setQueryData(key, [
          { name: '인구 분석', is_active: true },
          { name: '복지 분석', is_active: false },
        ]);
        const markup = render();
        assert.match(markup, /인구 분석/);
        assert.match(markup, /복지 분석/);
        assert.match(markup, /공개 여부/);
        assert.match(markup, />공개</);
        assert.match(markup, />비공개</);
        client.setQueryData(key, []);
        assert.match(render(), /연결된 미션 정보가 없습니다/);
        client.removeQueries({ queryKey: key });
        await assert.rejects(
          client.fetchQuery({
            queryKey: key,
            queryFn: () => Promise.reject(new Error('사용 미션 조회 실패')),
          })
        );
        assert.match(render(), /사용 미션 조회 실패/);
        assert.match(render(), /다시 시도/);
      } finally {
        client.clear();
      }
    });

    await t.test('mission changes invalidate dataset usage lists', async () => {
      const hooks = await server.ssrLoadModule('/src/hooks/useMissions.js');
      const { datasetQueryKeys } = await server.ssrLoadModule('/src/hooks/useDatasets.js');
      const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
      function mutation(useHook) {
        let result;
        function Capture() {
          result = useHook();
          return null;
        }
        renderToString(createElement(QueryClientProvider, { client }, createElement(Capture)));
        return result;
      }
      try {
        api.defaults.adapter = async config => response(config, {});
        for (const [useHook, variables] of [
          [
            hooks.useCreateMission,
            { name: '신규 미션', description: '배경', dataset_ids: ['target'] },
          ],
          [hooks.useUpdateMission, { id: 'mission-id', values: { dataset_ids: [] } }],
          [hooks.useToggleMissionStatus, 'mission-id'],
          [hooks.useDeleteMission, 'mission-id'],
        ]) {
          client.setQueryData(datasetQueryKeys.missions('target'), []);
          client.setQueryData(datasetQueryKeys.missions('other'), []);
          await mutation(useHook).mutateAsync(variables);
          assert.equal(
            client.getQueryState(datasetQueryKeys.missions('target')).isInvalidated,
            true
          );
          assert.equal(
            client.getQueryState(datasetQueryKeys.missions('other')).isInvalidated,
            true
          );
        }
      } finally {
        client.clear();
      }
    });

    await t.test(
      'preview requests preserve separate columns, string values and null cells',
      async () => {
        const controller = new AbortController();
        const preview = {
          columns: ['환자번호', '연령', '성별', '비고'],
          rows: [
            ['P00001', '20', '남성', null],
            ['P00002', '0', '여성', '확인 필요'],
          ],
        };
        api.defaults.adapter = async config => {
          assert.equal(config.url, '/professor/datasets/id%2Fwith%20space/preview');
          assert.equal(config.method, 'get');
          assert.equal(config.signal, controller.signal);
          assert.equal(config.withCredentials, true);
          return response(config, preview);
        };
        assert.deepEqual(
          await getDatasetPreview('id/with space', { signal: controller.signal }),
          preview
        );
      }
    );

    await t.test(
      'preview renders API cells, empty states, loading and retry without mock files',
      async () => {
        const { DatasetApiPreview } = await server.ssrLoadModule(
          '/src/pages/admin/datasets/DatasetPreview.jsx'
        );
        const { datasetQueryKeys } = await server.ssrLoadModule('/src/hooks/useDatasets.js');
        const client = new QueryClient({
          defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity } },
        });
        const key = datasetQueryKeys.preview('preview-id');
        const render = () =>
          renderToString(
            createElement(
              QueryClientProvider,
              { client },
              createElement(DatasetApiPreview, { datasetId: 'preview-id' })
            )
          );
        try {
          assert.match(render(), /데이터셋을 불러오고 있습니다/);
          client.setQueryData(key, {
            columns: ['항목', '값', '비고'],
            rows: [
              ['대상', '0', null],
              ['<script>안전</script>', '12', '확인 필요'],
            ],
          });
          let markup = render();
          assert.match(markup, /상위 2행 미리보기/);
          assert.match(markup, /최대 50행/);
          assert.match(markup, /빈 값/);
          assert.match(markup, />0<\/td>/);
          assert.match(markup, /확인 필요/);
          assert.doesNotMatch(markup, /<script>/);
          assert.doesNotMatch(markup, /총 2행/);
          assert.match(markup, /&lt;script&gt;/);
          client.setQueryData(key, { columns: ['항목'], rows: [] });
          assert.match(render(), /표시할 데이터 행이 없습니다/);
          client.setQueryData(key, { columns: [], rows: [] });
          assert.match(render(), /미리보기할 데이터가 없습니다/);
          client.removeQueries({ queryKey: key });
          await assert.rejects(
            client.fetchQuery({
              queryKey: key,
              queryFn: () => Promise.reject(new Error('미리보기 조회 실패')),
            })
          );
          markup = render();
          assert.match(markup, /미리보기 조회 실패/);
          assert.match(markup, /다시 시도/);
        } finally {
          client.clear();
        }
      }
    );

    await t.test(
      'saving invalidates preview data and deleting removes only the target cache',
      async () => {
        const hooks = await server.ssrLoadModule('/src/hooks/useDatasets.js');
        const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
        function mutation(useHook) {
          let result;
          function Capture() {
            result = useHook();
            return null;
          }
          renderToString(createElement(QueryClientProvider, { client }, createElement(Capture)));
          return result;
        }
        const preview = { columns: ['항목'], rows: [['이전 값']] };
        try {
          client.setQueryData(hooks.datasetQueryKeys.preview('target'), preview);
          client.setQueryData(hooks.datasetQueryKeys.preview('other'), preview);
          client.setQueryData(hooks.datasetQueryKeys.detail('target'), { name: '대상' });
          client.setQueryData(hooks.datasetQueryKeys.missions('target'), []);
          client.setQueryData(hooks.datasetQueryKeys.missions('other'), []);
          api.defaults.adapter = async config => response(config, {});
          await mutation(hooks.useUpdateDataset).mutateAsync({
            id: 'target',
            ...values,
            file: new File(['항목\n새 값'], '수정.csv'),
          });
          assert.equal(
            client.getQueryState(hooks.datasetQueryKeys.preview('target')).isInvalidated,
            true
          );
          await mutation(hooks.useDeleteDataset).mutateAsync('target');
          assert.equal(client.getQueryData(hooks.datasetQueryKeys.detail('target')), undefined);
          assert.equal(client.getQueryData(hooks.datasetQueryKeys.preview('target')), undefined);
          assert.equal(client.getQueryData(hooks.datasetQueryKeys.missions('target')), undefined);
          assert.deepEqual(client.getQueryData(hooks.datasetQueryKeys.missions('other')), []);
          assert.deepEqual(client.getQueryData(hooks.datasetQueryKeys.preview('other')), preview);
        } finally {
          client.clear();
        }
      }
    );

    await t.test(
      'download requests use the authenticated API and preserve file bytes',
      async () => {
        const controller = new AbortController();
        let calls = 0;
        api.defaults.adapter = async config => {
          calls++;
          assert.equal(config.method, 'get');
          assert.equal(config.url, '/professor/datasets/id%2Fwith%20space/download');
          assert.equal(config.responseType, 'blob');
          assert.equal(config.withCredentials, true);
          assert.equal(config.signal, controller.signal);
          return response(config, original);
        };
        const blob = await downloadDataset('id/with space', { signal: controller.signal });
        assert.deepEqual(
          new Uint8Array(await blob.arrayBuffer()),
          new Uint8Array(await original.arrayBuffer())
        );
        assert.equal(calls, 1);
      }
    );

    await t.test('API-backed file details restore the accessible download button', async () => {
      const { default: DatasetBasicInfo } = await server.ssrLoadModule(
        '/src/pages/admin/datasets/DatasetBasicInfo.jsx'
      );
      const markup = renderToString(
        createElement(DatasetBasicInfo, {
          dataset: { name: values.name, source: values.source },
          current: { fileName: '춘천시 인구 현황.csv', fileSize: original.size },
          onDownload: () => downloadDataset('dataset-id'),
        })
      );
      assert.match(markup, /aria-label="춘천시 인구 현황.csv 다운로드"/);
      assert.doesNotMatch(markup, /title="원본 파일 다운로드"/);
      assert.doesNotMatch(markup, /disabled=""/);
    });

    await t.test(
      'metadata edits reuse the downloaded bytes and original Korean filename',
      async () => {
        const calls = [];
        api.defaults.adapter = async config => {
          calls.push(config);
          if (config.url.endsWith('/download')) {
            assert.equal(config.responseType, 'blob');
            return response(config, original);
          }
          if (config.method === 'get')
            return response(config, { file_name: '춘천시 인구 현황.csv' });
          const form = config.data;
          assert.equal(form.get('name'), values.name);
          assert.equal(form.get('description'), values.description);
          assert.equal(form.get('file').name, '춘천시 인구 현황.csv');
          assert.deepEqual(
            new Uint8Array(await form.get('file').arrayBuffer()),
            new Uint8Array(await original.arrayBuffer())
          );
          return response(config, { name: values.name });
        };
        await updateDataset({ id: 'dataset-id', ...values });
        assert.deepEqual(
          calls.map(c => c.method),
          ['get', 'get', 'patch']
        );
        assert.deepEqual(
          calls.map(c => c.url),
          [
            '/professor/datasets/dataset-id',
            '/professor/datasets/dataset-id/download',
            '/professor/datasets/dataset-id',
          ]
        );
      }
    );

    await t.test('a validated replacement is uploaded directly', async () => {
      const replacement = new File(['지역,인구\n동면,100'], '교체.csv');
      const calls = [];
      api.defaults.adapter = async config => {
        calls.push(config);
        assert.equal(config.data.get('file').name, replacement.name);
        assert.equal(await config.data.get('file').text(), await replacement.text());
        return response(config, {});
      };
      await updateDataset({ id: 'dataset-id', ...values, file: replacement });
      assert.deepEqual(
        calls.map(c => c.method),
        ['patch']
      );
    });

    await t.test(
      'failed downloads prevent metadata from being saved with an invalid file',
      async () => {
        const calls = [];
        api.defaults.adapter = async config => {
          calls.push(config);
          if (config.url.endsWith('/download')) throw new Error('다운로드 실패');
          return response(config, { file_name: '원본.csv' });
        };
        await assert.rejects(updateDataset({ id: 'dataset-id', ...values }), /다운로드 실패/);
        assert.ok(calls.every(c => c.method === 'get'));
      }
    );

    await t.test('new registrations still require a nonempty file', async () => {
      await assert.rejects(createDataset(values), /데이터 파일/);
      await assert.rejects(createDataset({ ...values, file: new Blob([]) }), /데이터 파일/);
    });
  } finally {
    await server.close();
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
    delete globalThis.window;
  }
});
