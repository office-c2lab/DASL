import { createStudentPracticeViewStore } from './studentPracticeViewContext.js';
import {
  analysisWorkspaceMatchesRun,
  getAnalysisRunReadiness,
  normalizeAnalysisWorkspace,
} from '../pages/student/missions/analysis/missionAnalysisState.js';
import { create } from 'zustand';
import {
  getAnalysisChartSettings,
  getAnalysisChartTypeOptions,
  getAnalysisNumericColumns,
  getAnalysisResultTable,
} from '../pages/student/missions/analysis/missionAnalysisResultData.js';
import { createJSONStorage, persist } from 'zustand/middleware';

const liveStudentAnalysisStore = create(
  persist(
    (set, get) => ({
      workspaces: {},
      runs: {},
      completions: {},
      updateChartSettings: (key, runId, patch) => {
        const state = get();
        const run = state.runs[key]?.find(item => item.id === runId);
        if (!run || run.status !== 'success' || !run.result) return false;
        const table = getAnalysisResultTable(run);
        if (
          patch.chartType !== undefined &&
          !getAnalysisChartTypeOptions(run).some(
            option => option.value === patch.chartType && !option.disabled
          )
        )
          return false;
        if (
          patch.xColumn !== undefined &&
          patch.xColumn !== 'row' &&
          !table.columns.some((_, index) => String(index) === patch.xColumn)
        )
          return false;
        if (
          patch.yColumn !== undefined &&
          !getAnalysisNumericColumns(table).some(option => option.value === patch.yColumn)
        )
          return false;
        const chartSettings = getAnalysisChartSettings(run, {
          ...getAnalysisChartSettings(run),
          ...patch,
        });
        if (JSON.stringify(run.chartSettings) === JSON.stringify(chartSettings)) return true;
        set({
          runs: {
            ...state.runs,
            [key]: state.runs[key].map(item =>
              item.id === runId ? { ...item, chartSettings } : item
            ),
          },
        });
        return true;
      },
      renameRun: (key, runId, name) => {
        const resultName = name.trim();
        const state = get();
        if (
          !resultName ||
          resultName.length > 100 ||
          !state.runs[key]?.some(run => run.id === runId)
        )
          return false;
        set({
          runs: {
            ...state.runs,
            [key]: state.runs[key].map(run => (run.id === runId ? { ...run, resultName } : run)),
          },
        });
        return true;
      },
      deleteRun: (key, runId) => get().deleteRuns(key, [runId]),
      deleteRuns: (key, runIds) => {
        const state = get();
        const ids = new Set(runIds);
        if (!state.runs[key]?.some(run => ids.has(run.id))) return false;
        const workspace = state.workspaces[key];
        const completions = { ...state.completions };
        if (ids.has(completions[key]?.runId)) delete completions[key];
        set({
          runs: { ...state.runs, [key]: state.runs[key].filter(run => !ids.has(run.id)) },
          completions,
          workspaces: workspace
            ? {
                ...state.workspaces,
                [key]: {
                  ...workspace,
                  activeRunId: ids.has(workspace.activeRunId) ? null : workspace.activeRunId,
                  viewedRunId: ids.has(workspace.viewedRunId) ? null : workspace.viewedRunId,
                },
              }
            : state.workspaces,
        });
        return true;
      },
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
        const completedAt = run.completedAt || new Date().toISOString();
        set({
          runs: {
            ...state.runs,
            [key]: state.runs[key].map(item =>
              item.id === runId
                ? { ...item, completedAt }
                : item.id === state.completions[key]?.runId && !item.completedAt
                  ? { ...item, completedAt: state.completions[key].completedAt || completedAt }
                  : item
            ),
          },
          completions: {
            ...state.completions,
            [key]: { runId, completedAt },
          },
        });
        return true;
      },
      updateWorkspace: (key, patch) =>
        set(state => ({
          workspaces: {
            ...state.workspaces,
            [key]: normalizeAnalysisWorkspace({ ...state.workspaces[key], ...patch }),
          },
        })),
      saveRun: (key, run, { activate = true } = {}) => {
        const draftRun = structuredClone(run);
        delete draftRun.completedAt;
        set(state => ({
          runs: { ...state.runs, [key]: [...(state.runs[key] ?? []), draftRun] },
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
        }));
      },
    }),
    {
      name: 'dasl.studentMissionAnalysis',
      storage: createJSONStorage(() => sessionStorage),
      version: 5,
      migrate: state => ({
        ...state,
        workspaces: Object.fromEntries(
          Object.entries(state.workspaces ?? {}).map(([key, workspace]) => [
            key,
            normalizeAnalysisWorkspace(workspace),
          ])
        ),
      }),
    }
  )
);

export const useStudentAnalysisStore = createStudentPracticeViewStore(
  liveStudentAnalysisStore,
  'analysisState'
);
