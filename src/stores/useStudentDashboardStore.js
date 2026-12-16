import { createStudentPracticeViewStore } from './studentPracticeViewContext.js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  getDashboardError,
  isDashboardComponent,
} from '../pages/student/missions/visualization/missionDashboard.js';

const liveStudentDashboardStore = create(
  persist(
    set => ({
      drafts: {},
      saved: {},
      updateDraft: (key, dashboard) =>
        set(state => ({ drafts: { ...state.drafts, [key]: structuredClone(dashboard) } })),
      saveDashboard: (key, dashboard, runs, completedRunId) => {
        if (!runs.some(run => run.id === completedRunId) || getDashboardError(dashboard, runs))
          return false;
        const used = new Set(
          dashboard.widgets
            .filter(widget => !isDashboardComponent(widget.type))
            .map(widget => widget.runId)
        );
        set(state => ({
          saved: {
            ...state.saved,
            [key]: {
              ...(runs.find(run => run.id === completedRunId)?.sourceSnapshot?.datasetId
                ? {
                    datasetId: runs.find(run => run.id === completedRunId).sourceSnapshot.datasetId,
                  }
                : {}),
              dashboard: structuredClone(dashboard),
              runs: structuredClone(runs.filter(run => used.has(run.id))),
              completedRunId,
              savedAt: new Date().toISOString(),
            },
          },
          drafts: { ...state.drafts, [key]: structuredClone(dashboard) },
        }));
        return true;
      },
    }),
    { name: 'dasl.studentMissionDashboards', storage: createJSONStorage(() => sessionStorage) }
  )
);

export const useStudentDashboardStore = createStudentPracticeViewStore(
  liveStudentDashboardStore,
  'dashboardState'
);
