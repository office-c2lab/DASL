import { create } from 'zustand';
import { useRestoreSystemStore } from './useRestoreSystemStore';
import { ensureMockStudentIdentity } from '../services/mockStudentIdentity';
import { ensureMockProfessorIdentity } from '../services/mockProfessorIdentity';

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
  sessionError: null,
  setUser: (user, loginId) => {
    if (!user || !Object.hasOwn(roleLabels, user.role) || typeof user.name !== 'string')
      throw new Error('서버의 계정 정보를 확인할 수 없습니다.');
    const account = loginId?.trim() || read(accountKey) || '';
    // /auth/me returns only name and role. A missing account hint requires login
    // before local practice or professor management can be linked to the account.
    if (['student', 'professor'].includes(user.role) && !account) {
      get().logout();
      return;
    }
    const userId =
      user.role === 'student'
        ? ensureMockStudentIdentity(user, account)
        : ensureMockProfessorIdentity(user, account);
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
      profile: { username: account, ...(userId ? { userId } : {}) },
      sessionRestoreId: restoreId,
      expiredByRestoreId: null,
      sessionError: null,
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
      sessionError: null,
    });
  },
  restoreUser: user => {
    try {
      get().setUser(user);
    } catch (error) {
      set({ isLoggedIn: false, sessionError: error });
    }
  },
  clearSessionError: () => set({ sessionError: null }),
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
