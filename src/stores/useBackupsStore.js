import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { isRestoreMaintenance, useRestoreSystemStore } from './useRestoreSystemStore';
import {
  createBackupExamples,
  createRestoreExamples,
  defaultBackupSettings,
  makeBackupName,
  backupTargets,
  createBackupStatusExamples,
  createRestoreStatusExamples,
  isBackupOperationRunning,
  normalizeBackupRecord,
  backupDeletionReason,
} from '../pages/admin/system/backup/backupData';

const storageKey = 'dasl.backups';
const storageVersion = 3;
const restoreWorkers = new Map();

function reconcileRestoreState(state, operation) {
  if (!operation?.id) return state;
  const patch = Object.fromEntries(Object.entries(operation).filter(([, value]) => value !== null));
  const existing = state.restores.find(row => row.id === operation.id);
  const source = operation.backupSnapshot;
  const record = normalizeBackupRecord({
    ...existing,
    ...patch,
    isExample: false,
    name: operation.name ?? existing?.name ?? source?.name ?? '데이터 복구',
    createdAt: existing?.createdAt ?? operation.startedAt,
    type: operation.type ?? existing?.type ?? source?.type ?? 'manual',
  });
  let backups = state.backups;
  const completedSafety = operation.safetyBackupSnapshot;
  if (
    completedSafety?.status === 'completed' &&
    backups.some(row => row.id === completedSafety.id && row.status !== 'completed')
  ) {
    backups = backups.map(row =>
      row.id === completedSafety.id ? normalizeBackupRecord(completedSafety) : row
    );
  }
  if (isRestoreMaintenance(operation)) {
    const snapshots = [source];
    if (
      ['safety', 'restore', 'verify', 'normalize', 'rollback'].includes(operation.currentStep) ||
      operation.completedSteps?.includes('safety')
    )
      snapshots.push(operation.safetyBackupSnapshot);
    for (const snapshot of snapshots.filter(Boolean)) {
      const local = backups.find(row => row.id === snapshot.id);
      if (!local) backups = [normalizeBackupRecord(snapshot), ...backups];
      else if (snapshot.status === 'completed' && local.status !== 'completed')
        backups = backups.map(row =>
          row.id === snapshot.id ? normalizeBackupRecord(snapshot) : row
        );
    }
  }
  return {
    ...state,
    backups,
    restores: existing
      ? state.restores.map(row => (row.id === record.id ? record : row))
      : [record, ...state.restores],
  };
}

// Frontend demonstration state. Production jobs must be supplied by the backup service.
function readState() {
  try {
    useRestoreSystemStore.getState().refresh();
    const operation = useRestoreSystemStore.getState().operation;
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (
      [1, 2, storageVersion].includes(saved?.version) &&
      Array.isArray(saved.backups) &&
      Array.isArray(saved.restores)
    ) {
      const recoverInterrupted = rows =>
        rows.map(row =>
          ['running', 'queued'].includes(row.status) &&
          !row.isExample &&
          row.id !== operation?.id &&
          row.id !== operation?.safetyBackupId
            ? {
                ...row,
                status: 'failed',
                error: '작업 완료 상태를 확인할 수 없습니다. 다시 실행해 주세요.',
              }
            : row
        );
      let backups = recoverInterrupted(saved.backups);
      let restores = recoverInterrupted(saved.restores);
      if (saved.version < storageVersion) {
        const mergeExamples = (rows, examples) => [
          ...examples.filter(example => !rows.some(row => row.id === example.id)),
          ...rows,
        ];
        backups = mergeExamples(backups, createBackupStatusExamples());
        restores = mergeExamples(restores, createRestoreStatusExamples(backups));
      }
      const state = reconcileRestoreState(
        {
          settings: { ...defaultBackupSettings, ...saved.settings },
          backups: backups.map(normalizeBackupRecord),
          restores: restores.map(normalizeBackupRecord),
        },
        operation
      );
      if (saved.version < storageVersion || operation) {
        try {
          sessionStorage.setItem(storageKey, JSON.stringify({ version: storageVersion, ...state }));
        } catch {
          /* Keep loaded records if migration cannot be persisted. */
        }
      }
      return state;
    }
  } catch {
    /* Start with examples when browser storage is unavailable. */
  }
  const backups = createBackupExamples();
  return {
    settings: { ...defaultBackupSettings },
    backups,
    restores: createRestoreExamples(backups),
  };
}

function administrator({ allowMaintenance = false } = {}) {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'admin') throw new Error('관리자만 실행할 수 있습니다.');
  useRestoreSystemStore.getState().refresh();
  if (!allowMaintenance && isRestoreMaintenance(useRestoreSystemStore.getState().operation))
    throw new Error('시스템 점검 중에는 추가 작업을 요청할 수 없습니다.');
  return auth.profile.username || auth.name;
}

export const useBackupsStore = create((set, get) => {
  const commit = changes => {
    const state = {
      settings: get().settings,
      backups: get().backups,
      restores: get().restores,
      ...changes,
    };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ version: storageVersion, ...state }));
    } catch {
      throw new Error('변경 사항을 저장할 수 없습니다. 브라우저 저장 공간을 확인해 주세요.');
    }
    set(state);
  };
  const isRunning = () => isBackupOperationRunning([...get().backups, ...get().restores]);
  function finishExample(kind, id, size) {
    commit({
      [kind]: get()[kind].map(row =>
        row.id === id
          ? {
              ...row,
              status: 'completed',
              finishedAt: new Date().toISOString(),
              progress: 100,
              ...(size === undefined ? {} : { size }),
            }
          : row
      ),
    });
    if (kind === 'restores')
      useRestoreSystemStore.getState().update(get().restores.find(row => row.id === id));
  }
  async function completeExample(kind, id, size) {
    await new Promise(resolve => setTimeout(resolve, 900));
    finishExample(kind, id, size);
  }
  function updateRestore(id, changes) {
    commit({ restores: get().restores.map(row => (row.id === id ? { ...row, ...changes } : row)) });
    useRestoreSystemStore.getState().update(get().restores.find(row => row.id === id));
  }
  async function advanceRestoreStep(id, key, target, duration, onComplete) {
    const job = get().restores.find(row => row.id === id);
    updateRestore(id, { currentStep: key });
    const start = job.progress ?? 0;
    for (let tick = 1; tick <= 6; tick += 1) {
      await new Promise(resolve => setTimeout(resolve, duration / 6));
      updateRestore(id, { progress: Math.round(start + ((target - start) * tick) / 6) });
    }
    onComplete?.();
    updateRestore(id, {
      completedSteps: [...(get().restores.find(row => row.id === id).completedSteps ?? []), key],
    });
  }
  function syncRestoreState() {
    useRestoreSystemStore.getState().refresh();
    const operation = useRestoreSystemStore.getState().operation;
    if (!operation) return;
    commit(
      reconcileRestoreState(
        { settings: get().settings, backups: get().backups, restores: get().restores },
        operation
      )
    );
  }
  async function executeRestoreJob(id) {
    useRestoreSystemStore.getState().refresh();
    const operation = useRestoreSystemStore.getState().operation;
    if (operation?.id !== id) return;
    const record = get().restores.find(row => row.id === id) ?? operation;
    if (operation.status === 'completed') {
      syncRestoreState();
      return;
    }
    if (operation.status === 'failed') {
      syncRestoreState();
      throw new Error(operation.error || '복구 작업이 중단되었습니다.');
    }
    const safetyBackup = record.safetyBackupSnapshot ?? operation.safetyBackupSnapshot;
    const latestSize = record.safetyBackupSize ?? operation.safetyBackupSize ?? 0;
    try {
      syncRestoreState();
      const resumed = get().restores.find(row => row.id === id);
      if (resumed.currentStep === 'rollback')
        throw new Error(resumed.error || '복구 작업을 완료하지 못했습니다.');
      const plan = [
        ['validate', 10, 500],
        ['restrict', 15, 350],
        ['safety', 35, 900],
        ['restore', 80, 1800],
        ['verify', 95, 600],
        ['normalize', 100, 450],
      ];
      for (const [key, target, duration] of plan) {
        const current = get().restores.find(row => row.id === id);
        if (current.completedSteps?.includes(key)) continue;
        if (key === 'safety') {
          if (!safetyBackup)
            throw new Error('안전 백업 상태를 확인할 수 없습니다. 시스템 점검이 필요합니다.');
          if (!get().backups.some(row => row.id === safetyBackup.id)) {
            const now = new Date().toISOString();
            commit({
              backups: [{ ...safetyBackup, createdAt: now, startedAt: now }, ...get().backups],
            });
          }
          await advanceRestoreStep(id, key, target, duration, () => {
            if (get().backups.find(row => row.id === safetyBackup.id)?.status !== 'completed')
              finishExample('backups', safetyBackup.id, latestSize);
            updateRestore(id, {
              safetyBackupSnapshot: get().backups.find(row => row.id === safetyBackup.id),
            });
          });
        } else await advanceRestoreStep(id, key, target, duration);
      }
      finishExample('restores', id);
    } catch (error) {
      let rollbackStatus = 'unknown';
      if (get().backups.find(row => row.id === record.safetyBackupId)?.status === 'completed') {
        try {
          updateRestore(id, {
            status: 'running',
            currentStep: 'rollback',
            rollbackStatus: 'running',
            error: error.message,
          });
          // Only the mock worker resumes here; production rollback confirmation belongs to the service.
          await new Promise(resolve => setTimeout(resolve, 700));
          updateRestore(id, { rollbackStatus: 'completed' });
          rollbackStatus = 'completed';
        } catch {
          rollbackStatus = 'failed';
        }
      }
      const failed = {
        restores: (get().restores.some(row => row.id === id)
          ? get().restores
          : [record, ...get().restores]
        ).map(row =>
          row.id === id
            ? {
                ...row,
                status: 'failed',
                finishedAt: new Date().toISOString(),
                error: error.message || '복구 작업을 완료하지 못했습니다.',
                rollbackStatus,
              }
            : row
        ),
        backups: get().backups.map(row =>
          row.id === record.safetyBackupId && row.status === 'running'
            ? {
                ...row,
                status: 'failed',
                finishedAt: new Date().toISOString(),
                error: '복구 전 안전 백업을 완료하지 못했습니다.',
              }
            : row
        ),
      };
      try {
        commit(failed);
      } catch {
        set(failed);
      }
      try {
        useRestoreSystemStore.getState().update(failed.restores.find(row => row.id === id));
      } catch {
        /* Keep maintenance active when shared state cannot be confirmed. */
      }
      throw error;
    }
  }
  function runRestoreWithLock(id) {
    if (restoreWorkers.has(id)) return restoreWorkers.get(id);
    const task = navigator.locks?.request
      ? navigator.locks.request('dasl.restore.worker', () => executeRestoreJob(id))
      : executeRestoreJob(id);
    const result = task.finally(() => restoreWorkers.delete(id));
    restoreWorkers.set(id, result);
    return result;
  }
  return {
    ...readState(),
    syncRestoreState,
    resumeRestore: () => {
      const auth = useAuthStore.getState();
      const operation = useRestoreSystemStore.getState().operation;
      if (
        !auth.isLoggedIn ||
        auth.role !== 'admin' ||
        !operation ||
        !['running', 'queued'].includes(operation.status)
      )
        return Promise.resolve();
      return runRestoreWithLock(operation.id);
    },
    saveSettings: settings => {
      administrator();
      if (
        !['daily', 'weekly', 'monthly'].includes(settings.cycle) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/u.test(settings.time) ||
        !['7', '30', '90'].includes(settings.retention) ||
        !/^[0-6]$/u.test(settings.weekday) ||
        !/^(?:[1-9]|1\d|2[0-8])$/u.test(settings.monthDay) ||
        typeof settings.enabled !== 'boolean'
      ) {
        throw new Error('백업 설정을 확인해 주세요.');
      }
      commit({ settings });
    },
    runBackup: async ({ memo = '' } = {}) => {
      const actor = administrator();
      if (isRunning()) throw new Error('진행 중인 작업이 완료된 후 실행해 주세요.');
      if (typeof memo !== 'string') throw new Error('메모를 확인해 주세요.');
      const id = crypto.randomUUID();
      const now = new Date();
      const latestSize =
        get().backups.find(row => row.status === 'completed' && row.size)?.size ?? 0;
      const record = {
        id,
        name: makeBackupName(now),
        type: 'manual',
        size: null,
        status: 'running',
        createdAt: now.toISOString(),
        startedAt: now.toISOString(),
        finishedAt: null,
        progress: 0,
        memo: memo.trim(),
        targets: [...backupTargets],
        actor,
        error: '',
      };
      commit({ backups: [record, ...get().backups] });
      await completeExample('backups', id, latestSize);
    },
    restoreBackup: async (id, { password = '', confirmed = false } = {}) => {
      const actor = administrator();
      if (typeof password !== 'string' || !password.trim())
        throw new Error('관리자 비밀번호를 입력해 주세요.');
      if (confirmed !== true) throw new Error('주의사항을 확인하고 데이터 복구에 동의해 주세요.');
      if (isRunning()) throw new Error('진행 중인 작업이 완료된 후 실행해 주세요.');
      const backup = get().backups.find(row => row.id === id);
      if (!backup || backup.status !== 'completed')
        throw new Error('완료된 백업만 복구할 수 있습니다.');
      const now = new Date().toISOString();
      const safetyBackup = {
        id: crypto.randomUUID(),
        name: `${makeBackupName(new Date(now))}_before_restore`,
        type: 'auto',
        status: 'running',
        size: null,
        createdAt: now,
        startedAt: now,
        finishedAt: null,
        progress: 0,
        actor: '시스템',
        targets: [...backupTargets],
        memo: '데이터 복구 전 자동 백업',
        error: '',
      };
      const latestSize =
        get().backups.find(row => row.status === 'completed' && row.size)?.size ?? 0;
      const record = {
        id: crypto.randomUUID(),
        backupId: id,
        name: backup.name,
        type: backup.type,
        status: 'running',
        createdAt: now,
        startedAt: now,
        finishedAt: null,
        progress: 0,
        size: backup.size,
        targets: backup.targets ?? [...backupTargets],
        actor,
        error: '',
        safetyBackupId: safetyBackup.id,
        currentStep: 'validate',
        completedSteps: [],
        restorePoint: backup.startedAt ?? backup.createdAt,
        rollbackStatus: null,
        backupSnapshot: backup,
        safetyBackupSnapshot: safetyBackup,
        safetyBackupSize: latestSize,
      };
      // Credentials are checked only for required input in this UI preview, and are never persisted.
      useRestoreSystemStore.getState().begin(record);
      try {
        commit({ restores: [record, ...get().restores] });
      } catch (error) {
        const failed = {
          ...record,
          status: 'failed',
          rollbackStatus: 'unknown',
          finishedAt: new Date().toISOString(),
          error: error.message,
        };
        set({ restores: [failed, ...get().restores.filter(row => row.id !== record.id)] });
        useRestoreSystemStore.getState().update(failed);
        throw error;
      }
      await runRestoreWithLock(record.id);
    },
    deleteBackup: id => {
      administrator({ allowMaintenance: true });
      const backup = get().backups.find(row => row.id === id);
      const reason = backupDeletionReason(
        backup,
        get().backups,
        get().restores,
        useRestoreSystemStore.getState().operation
      );
      if (reason) throw new Error(reason);
      commit({ backups: get().backups.filter(row => row.id !== id) });
    },
  };
});
