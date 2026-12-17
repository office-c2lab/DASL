import axiosInstance, { authSession } from './axiosInstance';

function validateUser(data) {
  if (
    !data ||
    typeof data.name !== 'string' ||
    !['student', 'professor', 'admin'].includes(data.role)
  )
    throw new Error('서버의 계정 정보를 확인할 수 없습니다.');
  return data;
}

export async function login({ loginId, password }) {
  const { data } = await axiosInstance.post(
    '/auth/login',
    { login_id: loginId.trim(), password },
    { skipAuthRefresh: true }
  );
  return validateUser(data);
}

export async function logout() {
  await axiosInstance.post('/auth/logout');
}

export async function getCurrentUser({ signal } = {}) {
  const { data } = await axiosInstance.get('/auth/me', { signal });
  return validateUser(data);
}

export async function refreshToken() {
  await authSession.refresh();
}
