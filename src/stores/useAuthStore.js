import { create } from 'zustand';

const sessionKey = 'dasl.previewLogin';
const roleKey = 'dasl.previewRole';
const nameKey = 'dasl.previewName';
const defaultName = '사용자';
const profileKey = 'dasl.previewProfile';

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
    } catch {
      // Keep navigation working in memory if browser storage is unavailable.
    }
    set({ isLoggedIn: true, role: selectedRole, name: displayName, profile });
  },
  logout: () => {
    for (const key of [sessionKey, roleKey, nameKey, profileKey]) {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // Always end the in-memory session even when storage is unavailable.
      }
    }
    set({ isLoggedIn: false, name: defaultName, profile: {} });
  },
}));
