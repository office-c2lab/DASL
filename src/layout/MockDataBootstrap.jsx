import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useBackupsStore } from '../stores/useBackupsStore';
import { useAuthStore } from '../stores/useAuthStore';

export default function MockDataBootstrap({ children }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    useBackupsStore
      .getState()
      .initializeMocks()
      .then(() => {
        useAuthStore.getState().syncFromAccounts();
        if (active) setReady(true);
      })
      .catch(error => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  if (ready) return children;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 text-center">
      <div className="space-y-4 text-sm text-muted">
        {error ? (
          <>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setError('');
                setAttempt(value => value + 1);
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
              className="mx-auto animate-spin text-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            <p role="status">데이터를 불러오는 중입니다.</p>
          </>
        )}
      </div>
    </main>
  );
}
