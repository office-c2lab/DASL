import { create } from 'zustand';
import { useRestoreSystemStore } from './useRestoreSystemStore';
import { ensureMockStudentIdentity } from '../services/mockStudentIdentity';

export const roleLabels = { student: '학생', professor: '교수자', admin: '관리자' };
const accountKey = 'dasl.authAccount';
const restoreKey = 'dasl.authRestoreId';

function read(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    // Authentication still works in memory when browser storage is unavailable.
  }
}

// Browser storage is only a display hint. Authentication is verified by /auth/me.
export const useAuthStore = create((set, get) => ({
  isLoggedIn: false,
  isInitialized: false,
  sessionVersion: 0,
  role: 'student',
  name: '사용자',
  profile: {},
  sessionRestoreId: null,
  expiredByRestoreId: null,
  setUser: (user, loginId) => {
    if (!user || !Object.hasOwn(roleLabels, user.role) || typeof user.name !== 'string')
      throw new Error('서버의 계정 정보를 확인할 수 없습니다.');
    const account = loginId?.trim() || read(accountKey) || '';
    // /auth/me currently returns only name and role, so an unknown student account
    // must log in again before local practice can be associated with that account.
    if (user.role === 'student' && !account) {
      get().logout();
      return;
    }
    const studentId = ensureMockStudentIdentity(user, account);
    const restoreId =
      loginId !== undefined ? useRestoreSystemStore.getState().lastSuccessId : read(restoreKey);
    save(accountKey, account);
    save(restoreKey, restoreId);
    set({
      isLoggedIn: true,
      isInitialized: true,
      sessionVersion: get().sessionVersion + 1,
      role: user.role,
      name: user.name,
      profile: { username: account, ...(studentId ? { userId: studentId } : {}) },
      sessionRestoreId: restoreId,
      expiredByRestoreId: null,
    });
  },
  logout: () => {
    save(accountKey, null);
    save(restoreKey, null);
    set({
      isLoggedIn: false,
      isInitialized: true,
      sessionVersion: get().sessionVersion + 1,
      name: '사용자',
      profile: {},
      sessionRestoreId: null,
      expiredByRestoreId: null,
    });
  },
  expireForRestore: id => {
    get().logout();
    set({ expiredByRestoreId: id });
  },
  acknowledgeRestore: () => set({ expiredByRestoreId: null }),
  updateName: () => {
    throw new Error('이름 변경은 아직 지원하지 않습니다. 관리자에게 문의해 주세요.');
  },
  changePassword: async () => {
    throw new Error('비밀번호 변경은 아직 지원하지 않습니다. 관리자에게 문의해 주세요.');
  },
}));
