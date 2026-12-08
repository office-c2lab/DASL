import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useStudentAnalysisStore = create(
  persist(
    set => ({
      workspaces: {},
      runs: {},
      updateWorkspace: (key, patch) =>
        set(state => ({
          workspaces: { ...state.workspaces, [key]: { ...state.workspaces[key], ...patch } },
        })),
      saveRun: (key, run, { activate = true } = {}) =>
        set(state => ({
          runs: { ...state.runs, [key]: [...(state.runs[key] ?? []), structuredClone(run)] },
          workspaces: activate
            ? {
                ...state.workspaces,
                [key]: { ...state.workspaces[key], activeRunId: run.id, tab: 'result' },
              }
            : state.workspaces,
        })),
    }),
    { name: 'dasl.studentMissionAnalysis', storage: createJSONStorage(() => sessionStorage) }
  )
);
