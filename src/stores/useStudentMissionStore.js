import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export function getSelectedDatasetIds(selection) {
  return Array.isArray(selection)
    ? selection.slice(0, 1)
    : typeof selection === 'string'
      ? [selection]
      : [];
}

export const useStudentMissionStore = create(
  persist(
    (set, get) => ({
      datasetSelections: {},
      profilingRuns: {},
      profilingDrafts: {},
      profilingReviews: {},
      qualityIssues: {},
      saveProfilingDraft: (key, draft) =>
        set(state => ({
          profilingDrafts: { ...state.profilingDrafts, [key]: draft },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      completeProfilingReview: (key, runId) => {
        const state = get();
        const result = state.profilingRuns[key];
        const draft = state.profilingDrafts[key];
        if (!runId || result?.id !== runId || result.scope !== 'full') return false;
        if (
          draft &&
          ['columns', 'checks'].some(
            field =>
              draft[field].length !== result[field].length ||
              draft[field].some(value => !result[field].includes(value))
          )
        )
          return false;
        set({ profilingReviews: { ...state.profilingReviews, [key]: { runId } } });
        return true;
      },
      saveProfilingRun: (key, result) =>
        set(state => ({
          profilingRuns: { ...state.profilingRuns, [key]: result },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      addQualityIssue: (key, issue) =>
        set(state => ({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: [...(state.qualityIssues[key] ?? []), issue],
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      removeQualityIssue: (key, issueId) =>
        set(state => ({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: (state.qualityIssues[key] ?? []).filter(issue => issue.id !== issueId),
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      selectDataset: (studentId, missionId, datasetId) =>
        set(state => ({
          datasetSelections: {
            ...state.datasetSelections,
            [studentId]: { ...state.datasetSelections[studentId], [missionId]: datasetId },
          },
        })),
    }),
    {
      name: 'dasl.studentMissionSelections',
      storage: createJSONStorage(() => sessionStorage),
      version: 2,
      migrate: state => ({
        ...state,
        datasetSelections: Object.fromEntries(
          Object.entries(state.datasetSelections ?? {}).map(([studentId, missions]) => [
            studentId,
            Object.fromEntries(
              Object.entries(missions).map(([missionId, selection]) => [
                missionId,
                {
                  'mission-population': 'population',
                  'mission-traffic': 'traffic',
                  'mission-consumption': 'consumption',
                  'mission-waste': 'waste',
                }[getSelectedDatasetIds(selection)[0]] ??
                  getSelectedDatasetIds(selection)[0] ??
                  null,
              ])
            ),
          ])
        ),
        profilingRuns: Object.fromEntries(
          Object.entries(state.profilingRuns ?? {}).filter(([, result]) => result.scope === 'full')
        ),
        profilingReviews: Object.fromEntries(
          Object.entries(state.profilingReviews ?? {}).filter(
            ([key]) => state.profilingRuns?.[key]?.scope === 'full'
          )
        ),
        profilingDrafts: Object.fromEntries(
          Object.entries(state.profilingDrafts ?? {}).filter(
            ([key]) => state.profilingRuns?.[key]?.scope === 'full'
          )
        ),
      }),
    }
  )
);
