import { create } from 'zustand';
import { isRestoreMaintenance, useRestoreSystemStore } from './useRestoreSystemStore';

const sessionKey = 'dasl.previewLogin';
const roleKey = 'dasl.previewRole';
const nameKey = 'dasl.previewName';
const defaultName = '사용자';
const profileKey = 'dasl.previewProfile';
const restoreGenerationKey = 'dasl.sessionRestoreId';
const expiredRestoreKey = 'dasl.expiredByRestoreId';

function readProfile() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(profileKey));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function saveProfile(profile) {
  try {
    sessionStorage.setItem(profileKey, JSON.stringify(profile));
  } catch {
    // The preview remains usable without browser storage.
  }
}

export const roleLabels = { student: '학생', professor: '교수자', admin: '관리자' };

function readSession() {
  try {
    const isLoggedIn = sessionStorage.getItem(sessionKey) === 'true';
    const savedRole = sessionStorage.getItem(roleKey);
    return {
      isLoggedIn,
      role: Object.hasOwn(roleLabels, savedRole) ? savedRole : 'student',
      name: sessionStorage.getItem(nameKey)?.trim() || defaultName,
      sessionRestoreId: sessionStorage.getItem(restoreGenerationKey),
      expiredByRestoreId: sessionStorage.getItem(expiredRestoreKey),
    };
  } catch {
    return { isLoggedIn: false, role: 'student', name: defaultName };
  }
}

// Temporary UI session until real authentication is connected.
export const useAuthStore = create((set, get) => ({
  ...readSession(),
  profile: readProfile(),
  updateName: name => {
    const displayName = name.trim();
    if (!displayName) return;
    try {
      sessionStorage.setItem(nameKey, displayName);
    } catch {
      // Keep profile editing usable without browser storage.
    }
    set({ name: displayName });
  },
  login: (role = 'student', name = '') => {
    const selectedRole = Object.hasOwn(roleLabels, role) ? role : 'student';
    const system = useRestoreSystemStore.getState();
    if (selectedRole !== 'admin' && isRestoreMaintenance(system.operation))
      throw new Error('시스템 점검 중입니다. 작업 완료 후 다시 이용해 주세요.');
    const displayName = name.trim() || defaultName;
    const previousProfile = get().profile;
    const profile = {
      ...(get().role === selectedRole && previousProfile.username === name.trim()
        ? previousProfile
        : {}),
      username: name.trim(),
      lastLoginAt: new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date()),
    };
    saveProfile(profile);
    try {
      sessionStorage.setItem(sessionKey, 'true');
      sessionStorage.setItem(roleKey, selectedRole);
      sessionStorage.setItem(nameKey, displayName);
      if (system.lastSuccessId) sessionStorage.setItem(restoreGenerationKey, system.lastSuccessId);
      else sessionStorage.removeItem(restoreGenerationKey);
      sessionStorage.removeItem(expiredRestoreKey);
    } catch {
      // Keep navigation working in memory if browser storage is unavailable.
    }
    set({
      isLoggedIn: true,
      role: selectedRole,
      name: displayName,
      profile,
      sessionRestoreId: system.lastSuccessId,
      expiredByRestoreId: null,
    });
  },
  logout: () => {
    for (const key of [
      sessionKey,
      roleKey,
      nameKey,
      profileKey,
      restoreGenerationKey,
      expiredRestoreKey,
    ]) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // Always end the in-memory session even when storage is unavailable.
      }
    }
    set({
      isLoggedIn: false,
      name: defaultName,
      profile: {},
      sessionRestoreId: null,
      expiredByRestoreId: null,
    });
  },
  expireForRestore: id => {
    const role = get().role;
    for (const key of [sessionKey, nameKey, profileKey, restoreGenerationKey]) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Clear the in-memory session below. */
      }
    }
    try {
      sessionStorage.setItem(expiredRestoreKey, id);
      sessionStorage.setItem(roleKey, role);
    } catch {
      /* Preserve role in memory. */
    }
    set({
      isLoggedIn: false,
      name: defaultName,
      profile: {},
      sessionRestoreId: null,
      expiredByRestoreId: id,
    });
  },
  acknowledgeRestore: () => {
    try {
      sessionStorage.removeItem(expiredRestoreKey);
    } catch {
      /* Update memory below. */
    }
    set({ expiredByRestoreId: null });
  },
}));
