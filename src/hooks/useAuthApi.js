import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, login, logout, refreshToken } from '../api/authApi';
import { roleLabels, useAuthStore } from '../stores/useAuthStore';
import { isRestoreMaintenance, useRestoreSystemStore } from '../stores/useRestoreSystemStore';

export const authQueryKeys = {
  currentUser: ['auth', 'me'],
};

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    onMutate: async () => {
      await client.cancelQueries();
      client.removeQueries({ predicate: query => query.queryKey[0] !== 'auth' });
      client.setQueryData(authQueryKeys.currentUser, null);
      useAuthStore.getState().logout();
    },
    mutationFn: async ({ loginId, password, role }) => {
      if (!loginId?.trim() || !password) throw new Error('아이디와 비밀번호를 입력해 주세요.');
      if (role !== 'admin' && isRestoreMaintenance(useRestoreSystemStore.getState().operation))
        throw new Error('시스템 점검 중입니다. 작업 완료 후 다시 이용해 주세요.');
      const user = await login({ loginId, password });
      if (!Object.hasOwn(roleLabels, user.role))
        throw new Error('서버의 계정 정보를 확인할 수 없습니다.');
      if (user.role !== role) {
        await logout();
        throw new Error('로그인에 실패했습니다.');
      }
      // Confirm the cookie is usable before opening protected pages.
      const currentUser = await getCurrentUser();
      if (
        currentUser.role !== role ||
        (role !== 'admin' && isRestoreMaintenance(useRestoreSystemStore.getState().operation))
      ) {
        await logout();
        throw new Error('계정 또는 시스템 상태가 변경되었습니다. 다시 로그인해 주세요.');
      }
      return currentUser;
    },
    onSuccess: (user, { loginId, role }) => {
      if (user.role !== role) throw new Error('계정 정보가 변경되었습니다. 다시 로그인해 주세요.');
      useAuthStore.getState().setUser(user, loginId);
      client.setQueryData(authQueryKeys.currentUser, user);
    },
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    onMutate: () => client.cancelQueries(),
    mutationFn: async () => {
      try {
        await logout();
      } catch (error) {
        // A rejected refresh means there is no authenticated session left to end.
        if (error.response?.status !== 401) throw error;
      }
    },
    onSuccess: () => {
      useAuthStore.getState().logout();
      client.removeQueries({ predicate: query => query.queryKey[0] !== 'auth' });
      client.setQueryData(authQueryKeys.currentUser, null);
    },
  });
}

export function useCurrentUser({ enabled = true } = {}) {
  return useQuery({
    queryKey: authQueryKeys.currentUser,
    queryFn: ({ signal }) => getCurrentUser({ signal }),
    enabled,
    retry: false,
  });
}

export function useRefreshToken() {
  return useMutation({ mutationFn: refreshToken });
}
