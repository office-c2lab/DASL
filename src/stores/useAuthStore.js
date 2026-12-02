import { create } from 'zustand';

const sessionKey = 'dasl.previewLogin';
const roleKey = 'dasl.previewRole';
const nameKey = 'dasl.previewName';
const defaultName = '미리보기 사용자';

export const roleLabels = { student: '학생', professor: '교수자', admin: '관리자' };

function readSession() {
  try {
    const isLoggedIn = sessionStorage.getItem(sessionKey) === 'true';
    const savedRole = sessionStorage.getItem(roleKey);
    return {
      isLoggedIn,
      role: Object.hasOwn(roleLabels, savedRole) ? savedRole : 'student',
      name: sessionStorage.getItem(nameKey)?.trim() || defaultName,
    };
  } catch {
    return { isLoggedIn: false, role: 'student', name: defaultName };
  }
}

// Temporary UI session until real authentication is connected.
export const useAuthStore = create(set => ({
  ...readSession(),
  login: (role = 'student', name = '') => {
    const selectedRole = Object.hasOwn(roleLabels, role) ? role : 'student';
    const displayName = name.trim() || defaultName;
    try {
      sessionStorage.setItem(sessionKey, 'true');
      sessionStorage.setItem(roleKey, selectedRole);
      sessionStorage.setItem(nameKey, displayName);
    } catch {
      // Keep navigation working in memory if browser storage is unavailable.
    }
    set({ isLoggedIn: true, role: selectedRole, name: displayName });
  },
  logout: () => {
    for (const key of [sessionKey, roleKey, nameKey]) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // Always end the in-memory session even when storage is unavailable.
      }
    }
    set({ isLoggedIn: false, name: defaultName });
  },
}));
