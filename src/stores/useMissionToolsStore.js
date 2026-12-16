import { create } from 'zustand';

export const useMissionToolsStore = create((set, get) => ({
  pageKey: null,
  active: null,
  enterPage: pageKey => set({ pageKey, active: 'stage' }),
  leavePage: pageKey => {
    if (get().pageKey === pageKey) set({ pageKey: null, active: null });
  },
  setActive: (pageKey, value) => {
    const state = get();
    if (state.pageKey !== pageKey) return;
    const active = typeof value === 'function' ? value(state.active) : value;
    if (active !== null && active !== 'stage' && active !== 'ai') return;
    if (active !== state.active) set({ active });
  },
}));
