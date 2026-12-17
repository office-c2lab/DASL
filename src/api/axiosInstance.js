import axios from 'axios';
import { installAuthSession } from './authSession';
import { useAuthStore } from '../stores/useAuthStore';
import { queryClient } from '../lib/queryClient';

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim();

if (!baseURL) {
  throw new Error('.env.local에 VITE_API_BASE_URL을 설정해 주세요.');
}

const axiosInstance = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : baseURL.replace(/\/+$/, ''),
  timeout: 30_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

export const authSession = installAuthSession(axiosInstance, {
  getSessionVersion: () => useAuthStore.getState().sessionVersion,
  onSessionExpired: () => {
    useAuthStore.getState().logout();
    queryClient.removeQueries({ predicate: query => query.queryKey[0] !== 'auth' });
    queryClient.setQueryData(['auth', 'me'], null);
  },
});

export default axiosInstance;
