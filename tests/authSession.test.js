import test from 'node:test';
import assert from 'node:assert/strict';
import axios, { AxiosError } from 'axios';
import { installAuthSession } from '../src/api/authSession.js';

function unauthorized(config, status = 401) {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
    status,
    data: { detail: '로그인이 필요합니다.' },
    config,
    headers: {},
  });
}

function setup(adapter) {
  let version = 0;
  let expirations = 0;
  const client = axios.create({ adapter });
  const session = installAuthSession(client, {
    getSessionVersion: () => version,
    onSessionExpired: () => {
      expirations++;
      version++;
    },
  });
  return { client, session, changeSession: () => version++, expirations: () => expirations };
}

const success = config => ({
  status: 200,
  data: { name: '학생', role: 'student' },
  config,
  headers: {},
});

test('concurrent expired requests share one refresh and each retry once', async () => {
  let refreshes = 0;
  let retries = 0;
  const { client } = setup(async config => {
    if (config.url === '/auth/refresh') {
      refreshes++;
      await new Promise(resolve => setTimeout(resolve, 10));
      return { ...success(config), status: 204, data: '' };
    }
    if (!config.authRetried) throw unauthorized(config);
    retries++;
    return success(config);
  });
  const responses = await Promise.all([client.get('/auth/me'), client.get('/private')]);
  assert.equal(refreshes, 1);
  assert.equal(retries, 2);
  assert.equal(responses[0].data.role, 'student');
});

test('invalid refresh expires the session without a refresh loop', async () => {
  let requests = 0;
  const fixture = setup(async config => {
    requests++;
    throw unauthorized(config);
  });
  await assert.rejects(fixture.client.get('/auth/me'), error => error.response.status === 401);
  assert.equal(requests, 2);
  assert.equal(fixture.expirations(), 1);
});

test('a retried request returning 401 expires the session without another refresh', async () => {
  let refreshes = 0;
  const fixture = setup(async config => {
    if (config.url === '/auth/refresh') {
      refreshes++;
      return success(config);
    }
    throw unauthorized(config);
  });
  await assert.rejects(fixture.client.get('/private'));
  assert.equal(refreshes, 1);
  assert.equal(fixture.expirations(), 1);
});

test('bad login credentials do not trigger refresh or expire a session', async () => {
  let requests = 0;
  const fixture = setup(async config => {
    requests++;
    throw unauthorized(config);
  });
  await assert.rejects(fixture.client.post('/auth/login', {}, { skipAuthRefresh: true }));
  assert.equal(requests, 1);
  assert.equal(fixture.expirations(), 0);
});

test('a server error during refresh does not discard the session', async () => {
  const fixture = setup(async config => {
    throw unauthorized(config, config.url === '/auth/refresh' ? 503 : 401);
  });
  await assert.rejects(fixture.client.get('/private'), error => error.response.status === 503);
  assert.equal(fixture.expirations(), 0);
});

test('requests from a previous account cannot apply responses to a new session', async () => {
  let fixture;
  fixture = setup(async config => {
    fixture.changeSession();
    return success(config);
  });
  await assert.rejects(fixture.client.get('/auth/me'), axios.isCancel);
});

test('logout during refresh prevents replay of the original request', async () => {
  let fixture;
  let retries = 0;
  fixture = setup(async config => {
    if (config.url === '/auth/refresh') {
      fixture.changeSession();
      return success(config);
    }
    if (config.authRetried) retries++;
    throw unauthorized(config);
  });
  await assert.rejects(fixture.client.get('/private'), axios.isCancel);
  assert.equal(retries, 0);
  assert.equal(fixture.expirations(), 0);
});

test('aborted queries do not replay after refresh', async () => {
  const aborter = new AbortController();
  let retries = 0;
  const { client } = setup(async config => {
    if (config.url === '/auth/refresh') {
      aborter.abort();
      return success(config);
    }
    if (config.authRetried) retries++;
    throw unauthorized(config);
  });
  await assert.rejects(client.get('/private', { signal: aborter.signal }), axios.isCancel);
  assert.equal(retries, 0);
});
