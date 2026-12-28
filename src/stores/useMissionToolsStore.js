import { create } from 'zustand';

export const useMissionToolsStore = create((set, get) => ({
  pageKey: null,
  active: null,
  enterPage: (pageKey, active = 'stage') => set({ pageKey, active }),
  leavePage: pageKey => {
    if (get().pageKey === pageKey) set({ pageKey: null, active: null });
  },
  setActive: (pageKey, value) => {
    const state = get();
    if (state.pageKey !== pageKey) return;
    const active = typeof value === 'function' ? value(state.active) : value;
    if (active !== null && !['stage', 'report', 'ai'].includes(active)) return;
    if (active !== state.active) set({ active });
  },
}));
