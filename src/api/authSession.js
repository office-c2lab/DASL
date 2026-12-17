import { CanceledError } from 'axios';

// Share a single refresh request across simultaneous 401 responses.
export function installAuthSession(client, { getSessionVersion, onSessionExpired }) {
  let refreshPromise = null;

  function refresh() {
    if (!refreshPromise) {
      refreshPromise = client
        .post('/auth/refresh', undefined, { skipAuthRefresh: true })
        .finally(() => {
          refreshPromise = null;
        });
    }
    return refreshPromise;
  }

  function checkSession(config) {
    if (config.authSessionVersion !== getSessionVersion())
      throw new CanceledError('계정 세션이 변경되었습니다.');
  }

  client.interceptors.request.use(config => {
    config.authSessionVersion ??= getSessionVersion();
    checkSession(config);
    return config;
  });

  client.interceptors.response.use(
    response => {
      checkSession(response.config);
      return response;
    },
    async error => {
      const config = error.config;
      if (!config) throw error;
      checkSession(config);
      if (error.response?.status !== 401 || config.skipAuthRefresh) throw error;
      if (config.authRetried) {
        onSessionExpired();
        throw error;
      }
      config.authRetried = true;
      try {
        await refresh();
      } catch (refreshError) {
        checkSession(config);
        if ([401, 403].includes(refreshError.response?.status)) onSessionExpired();
        throw refreshError;
      }
      checkSession(config);
      return client(config);
    }
  );

  return { refresh };
}
