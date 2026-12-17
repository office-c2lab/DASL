import { useEffect } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useCurrentUser } from '../hooks/useAuthApi';
import { useAuthStore } from '../stores/useAuthStore';
import { getApiErrorMessage } from '../api/getApiErrorMessage';

export default function AuthSessionGate({ children }) {
  const initialized = useAuthStore(state => state.isInitialized);
  const sessionError = useAuthStore(state => state.sessionError);
  const { data, error, isSuccess, isError, isFetching, refetch } = useCurrentUser({
    enabled: !initialized,
  });

  useEffect(() => {
    if (initialized || isFetching) return;
    if (isSuccess) {
      if (data) useAuthStore.getState().restoreUser(data);
      else useAuthStore.getState().logout();
    } else if (isError && error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
  }, [initialized, data, error, isSuccess, isError, isFetching]);

  if (initialized) return children;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 text-center">
      <div className="space-y-4 text-sm text-muted" role="status">
        {(isError || sessionError) && !isFetching ? (
          <>
            <p>{getApiErrorMessage(sessionError ?? error, '로그인 상태를 확인하지 못했습니다.')}</p>
            <button
              type="button"
              onClick={() => {
                useAuthStore.getState().clearSessionError();
                void refetch();
              }}
              className="h-10 cursor-pointer rounded-lg bg-primary px-4 font-semibold text-surface hover:bg-deep-blue"
            >
              다시 시도
            </button>
          </>
        ) : (
          <>
            <LoaderCircle
              size={28}
              className="mx-auto animate-spin text-primary"
              aria-hidden="true"
            />
            <p>로그인 상태를 확인하고 있습니다.</p>
          </>
        )}
      </div>
    </main>
  );
}
