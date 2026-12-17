import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode, command }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, path.resolve('.'));
  const apiTarget = VITE_API_BASE_URL?.trim();

  if (command === 'build' && !apiTarget) {
    throw new Error('.env에 VITE_API_BASE_URL을 설정해 주세요.');
  }

  return {
    plugins: [react()],
    optimizeDeps: {
      include: ['papaparse', 'xlsx'],
    },
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      alias: {
        '@': path.resolve('./src'),
      },
    },
    server: {
      proxy:
        apiTarget && /^https?:\/\//i.test(apiTarget)
          ? {
              '/api/': {
                target: apiTarget,
                changeOrigin: true,
                rewrite: requestPath => requestPath.slice('/api'.length),
                cookiePathRewrite: { '/': '/api', '/auth': '/api/auth' },
                configure: proxy => {
                  proxy.on('proxyReq', proxyRequest => {
                    const cookieHeader = proxyRequest.getHeader('cookie');
                    if (typeof cookieHeader !== 'string') return;
                    const authCookies = new Set();
                    // Browsers send cookies for the most specific path first.
                    const cookies = cookieHeader.split(';').filter(cookie => {
                      const name = cookie.trim().split('=')[0];
                      if (!['access_token', 'refresh_token'].includes(name)) return true;
                      if (authCookies.has(name)) return false;
                      authCookies.add(name);
                      return true;
                    });
                    proxyRequest.setHeader('cookie', cookies.join(';'));
                  });
                },
              },
            }
          : undefined,
    },
  };
});
