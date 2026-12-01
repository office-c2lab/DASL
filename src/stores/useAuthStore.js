import { create } from 'zustand';

const sessionKey = 'dasl.previewLogin';

function readSession() {
  try {
    return sessionStorage.getItem(sessionKey) === 'true';
  } catch {
    return false;
  }
}

// Temporary UI session until real authentication is connected.
export const useAuthStore = create(set => ({
  isLoggedIn: readSession(),
  login: () => {
    try {
      sessionStorage.setItem(sessionKey, 'true');
    } catch {
      // Keep navigation working in memory if browser storage is unavailable.
    }
    set({ isLoggedIn: true });
  },
}));
