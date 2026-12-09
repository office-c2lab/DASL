import {
  analysisWorkspaceMatchesRun,
  getAnalysisRunReadiness,
} from '../pages/student/missions/analysis/missionAnalysisState.js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useStudentAnalysisStore = create(
  persist(
    (set, get) => ({
      workspaces: {},
      runs: {},
      completions: {},
      completeRun: (key, runId) => {
        const state = get(),
          workspace = state.workspaces[key],
          run = state.runs[key]?.find(item => item.id === runId);
        if (
          workspace?.activeRunId !== runId ||
          !analysisWorkspaceMatchesRun(workspace, run) ||
          !getAnalysisRunReadiness(run).allowed
        )
          return false;
        set({
          completions: {
            ...state.completions,
            [key]: { runId, completedAt: new Date().toISOString() },
          },
        });
        return true;
      },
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
                [key]: {
                  ...state.workspaces[key],
                  activeRunId: run.id,
                  viewedRunId: null,
                  tab: 'result',
                },
              }
            : state.workspaces,
        })),
    }),
    { name: 'dasl.studentMissionAnalysis', storage: createJSONStorage(() => sessionStorage) }
  )
);
