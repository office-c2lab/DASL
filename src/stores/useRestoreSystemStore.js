import { create } from 'zustand';

const storageKey = 'dasl.systemRestore';
const empty = { operation: null, lastSuccessId: null };

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.version === 1)
      return { operation: saved.operation ?? null, lastSuccessId: saved.lastSuccessId ?? null };
  } catch {
    /* Keep the current tab usable when storage is unavailable. */
  }
  return empty;
}

export function isRestoreMaintenance(operation) {
  return (
    operation &&
    (['running', 'queued'].includes(operation.status) ||
      (operation.status === 'failed' && operation.rollbackStatus !== 'completed'))
  );
}

function publicOperation(job) {
  return Object.fromEntries(
    [
      'id',
      'status',
      'progress',
      'currentStep',
      'completedSteps',
      'startedAt',
      'finishedAt',
      'restorePoint',
      'safetyBackupId',
      'backupId',
      'backupSnapshot',
      'safetyBackupSnapshot',
      'safetyBackupSize',
      'name',
      'type',
      'size',
      'actor',
      'targets',
      'memo',
      'rollbackStatus',
      'error',
    ].map(key => [key, job[key] ?? null])
  );
}

// Shared browser preview state. The production service must own maintenance and session invalidation.
export const useRestoreSystemStore = create((set, get) => {
  function persist(state) {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, ...state }));
    set(state);
  }
  return {
    ...readState(),
    begin: job => {
      const current = readState();
      if (isRestoreMaintenance(current.operation))
        throw new Error('시스템 점검 중에는 추가 작업을 요청할 수 없습니다.');
      try {
        persist({ ...current, operation: publicOperation(job) });
      } catch (error) {
        throw new Error('시스템 점검 상태를 공유할 수 없어 복구를 시작하지 못했습니다.', {
          cause: error,
        });
      }
    },
    update: job => {
      if (get().operation?.id !== job.id) return;
      const state = {
        operation: publicOperation(job),
        lastSuccessId: job.status === 'completed' ? job.id : get().lastSuccessId,
      };
      try {
        persist(state);
      } catch {
        if (job.status === 'failed')
          set({ ...state, operation: { ...state.operation, rollbackStatus: 'unknown' } });
        throw new Error('시스템 복구 상태를 저장할 수 없습니다. 시스템 점검이 필요합니다.');
      }
    },
    refresh: () => set(readState()),
  };
});

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) useRestoreSystemStore.getState().refresh();
});
window.addEventListener('focus', () => useRestoreSystemStore.getState().refresh());
