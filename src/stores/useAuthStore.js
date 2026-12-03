import { create } from 'zustand';
import { isRestoreMaintenance, useRestoreSystemStore } from './useRestoreSystemStore';
import { authenticateMockAccount } from '../services/mockAccounts';
import { createMockCredential, verifyMockCredential } from '../services/mockCredentials';
import {
  getMockDomain,
  mutateMockDomain,
  subscribeMockDomain,
} from '../services/mockDataRepository';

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
    const auth = get();
    const user = getMockDomain().users.find(
      item => item.id === auth.profile.userId || item.username === auth.profile.username
    );
    if (user)
      mutateMockDomain(data => ({
        ...data,
        users: data.users.map(item =>
          item.id === user.id ? { ...item, name: displayName } : item
        ),
      }));
    try {
      sessionStorage.setItem(nameKey, displayName);
    } catch {
      // Keep profile editing usable without browser storage.
    }
    set({ name: displayName });
  },
  login: async (role = 'student', name = '', password = '') => {
    const selectedRole = Object.hasOwn(roleLabels, role) ? role : 'student';
    let system = useRestoreSystemStore.getState();
    if (selectedRole !== 'admin' && isRestoreMaintenance(system.operation))
      throw new Error('시스템 점검 중입니다. 작업 완료 후 다시 이용해 주세요.');
    const user = await authenticateMockAccount(selectedRole, name, password);
    useRestoreSystemStore.getState().refresh();
    system = useRestoreSystemStore.getState();
    if (
      selectedRole !== 'admin' &&
      isRestoreMaintenance(useRestoreSystemStore.getState().operation)
    )
      throw new Error('시스템 점검 중입니다. 작업 완료 후 다시 이용해 주세요.');
    const displayName = user.name;
    const previousProfile = get().profile;
    const profile = {
      ...(get().role === selectedRole && previousProfile.username === user.username
        ? previousProfile
        : {}),
      userId: user.id,
      username: user.username,
      university: user.university,
      createdAt: user.createdAt,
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
  changePassword: async (currentPassword, newPassword) => {
    const auth = get();
    const user = getMockDomain().users.find(
      item => item.id === auth.profile.userId || item.username === auth.profile.username
    );
    if (
      !auth.isLoggedIn ||
      !user ||
      !(await verifyMockCredential(currentPassword, user.credential))
    )
      throw new Error('현재 비밀번호가 일치하지 않습니다.');
    const credential = await createMockCredential(newPassword);
    mutateMockDomain(data => {
      const current = data.users.find(item => item.id === user.id);
      if (!current || current.credential.digest !== user.credential.digest)
        throw new Error('계정 정보가 변경되었습니다. 다시 시도해 주세요.');
      return {
        ...data,
        users: data.users.map(item => (item.id === user.id ? { ...item, credential } : item)),
      };
    });
  },
  syncFromAccounts: () => {
    const auth = get();
    if (!auth.isLoggedIn || isRestoreMaintenance(useRestoreSystemStore.getState().operation))
      return;
    let account = auth.profile.userId
      ? getMockDomain().users.find(user => user.id === auth.profile.userId)
      : getMockDomain().users.find(
          user =>
            user.username === (auth.profile.username || `${auth.role}01`) && user.role === auth.role
        );
    if (!account && !auth.profile.userId)
      account = getMockDomain().users.find(
        user => user.username === `${auth.role}01` && user.role === auth.role
      );
    if (!account || account.status !== 'active') {
      if (auth.profile.userId) get().logout();
      return;
    }
    const profile = {
      ...auth.profile,
      userId: account.id,
      username: account.username,
      university: account.university,
      createdAt: account.createdAt,
    };
    if (auth.name === account.name && JSON.stringify(profile) === JSON.stringify(auth.profile))
      return;
    saveProfile(profile);
    try {
      sessionStorage.setItem(nameKey, account.name);
    } catch {
      /* Preserve the account in memory. */
    }
    set({ profile, name: account.name });
  },
}));

subscribeMockDomain(() => useAuthStore.getState().syncFromAccounts());
