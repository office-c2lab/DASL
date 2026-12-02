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
} from '../pages/admin/system/backup/backupData';

const storageKey = 'dasl.backups';
const storageVersion = 3;
// Frontend demonstration state. Production jobs must be supplied by the backup service.
function readState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (
      [1, 2, storageVersion].includes(saved?.version) &&
      Array.isArray(saved.backups) &&
      Array.isArray(saved.restores)
    ) {
      const recoverInterrupted = rows =>
        rows.map(row =>
          ['running', 'queued'].includes(row.status) && !row.isExample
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
      const state = {
        settings: { ...defaultBackupSettings, ...saved.settings },
        backups: backups.map(normalizeBackupRecord),
        restores: restores.map(normalizeBackupRecord),
      };
      if (saved.version < storageVersion) {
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

function administrator() {
  const auth = useAuthStore.getState();
  if (!auth.isLoggedIn || auth.role !== 'admin') throw new Error('관리자만 실행할 수 있습니다.');
  if (isRestoreMaintenance(useRestoreSystemStore.getState().operation))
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
    useRestoreSystemStore.getState().update(get().restores.find(row => row.id === id));
  }
  return {
    ...readState(),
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
      };
      // Credentials are checked only for required input in this UI preview, and are never persisted.
      useRestoreSystemStore.getState().begin(record);
      try {
        commit({ restores: [record, ...get().restores] });
        await advanceRestoreStep(record.id, 'validate', 10, 500);
        await advanceRestoreStep(record.id, 'restrict', 15, 350);
        const safetyStartedAt = new Date().toISOString();
        commit({
          backups: [
            { ...safetyBackup, createdAt: safetyStartedAt, startedAt: safetyStartedAt },
            ...get().backups,
          ],
        });
        await advanceRestoreStep(record.id, 'safety', 35, 900, () =>
          finishExample('backups', safetyBackup.id, latestSize)
        );
        await advanceRestoreStep(record.id, 'restore', 80, 1800);
        await advanceRestoreStep(record.id, 'verify', 95, 600);
        await advanceRestoreStep(record.id, 'normalize', 100, 450);
        finishExample('restores', record.id);
      } catch (error) {
        let rollbackStatus = 'unknown';
        if (get().backups.find(row => row.id === safetyBackup.id)?.status === 'completed') {
          try {
            updateRestore(record.id, {
              status: 'running',
              currentStep: 'rollback',
              rollbackStatus: 'running',
            });
            // Simulate confirmed safety restoration; production must use the service's rollback result.
            await new Promise(resolve => setTimeout(resolve, 700));
            updateRestore(record.id, { rollbackStatus: 'completed' });
            rollbackStatus = 'completed';
          } catch {
            rollbackStatus = 'failed';
          }
        }
        const failed = {
          restores: (get().restores.some(row => row.id === record.id)
            ? get().restores
            : [record, ...get().restores]
          ).map(row =>
            row.id === record.id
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
            row.id === safetyBackup.id && row.status === 'running'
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
          useRestoreSystemStore
            .getState()
            .update(failed.restores.find(row => row.id === record.id));
        } catch {
          /* Shared maintenance remains active until the service state can be confirmed. */
        }
        throw error;
      }
    },
    deleteBackup: id => {
      administrator();
      const backup = get().backups.find(row => row.id === id);
      if (!backup) throw new Error('백업을 찾을 수 없습니다.');
      if (!['completed', 'failed'].includes(backup.status))
        throw new Error('완료 또는 실패한 백업만 삭제할 수 있습니다.');
      if (
        get().restores.some(
          row => row.backupId === id && !row.isExample && ['running', 'queued'].includes(row.status)
        )
      )
        throw new Error('복구 작업에서 사용 중인 백업은 삭제할 수 없습니다.');
      commit({ backups: get().backups.filter(row => row.id !== id) });
    },
  };
});
