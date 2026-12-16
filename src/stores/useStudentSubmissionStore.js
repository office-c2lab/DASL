import { createStudentPracticeViewStore } from './studentPracticeViewContext.js';
import { v4 as uuidv4 } from 'uuid';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  emptyReport,
  getSubmissionError,
  prepareStudentSubmission,
} from '../pages/student/missions/submission/missionSubmission.js';
import { dashboardUsesDataset } from '../pages/student/missions/visualization/missionDashboard.js';

const datasetOf = saved =>
  saved?.datasetId ?? saved?.dashboard?.datasetId ?? saved?.runs?.[0]?.sourceSnapshot?.datasetId;
const belongs = (entry, datasetId) =>
  Boolean(entry && (!datasetId || dashboardUsesDataset(entry.savedDashboard, datasetId)));

const liveStudentSubmissionStore = create(
  persist(
    (set, get) => ({
      drafts: {},
      submissions: {},
      edits: {},
      revisions: {},
      beginEdit: (key, savedDashboard) => {
        const state = get();
        const datasetId = datasetOf(savedDashboard);
        const base = belongs(state.revisions[key], datasetId)
          ? state.revisions[key]
          : state.submissions[key]?.find(item => belongs(item, datasetId));
        if (!base || state.edits[key]) return false;
        set({
          edits: {
            ...state.edits,
            [key]: {
              report: structuredClone(base.report),
              savedDashboard: structuredClone(savedDashboard ?? base.savedDashboard),
            },
          },
        });
        return true;
      },
      cancelEdit: key => {
        if (!get().edits[key]) return false;
        set(state => ({
          edits: Object.fromEntries(Object.entries(state.edits).filter(([id]) => id !== key)),
        }));
        return true;
      },
      saveEdit: key => {
        const state = get();
        const edit = state.edits[key];
        if (!edit || getSubmissionError(edit.report, edit.savedDashboard)) return false;
        set({
          revisions: { ...state.revisions, [key]: structuredClone(edit) },
          edits: Object.fromEntries(Object.entries(state.edits).filter(([id]) => id !== key)),
        });
        return true;
      },
      updateDraft: (key, patch) => {
        const datasetId = patch.datasetId;
        if (belongs(get().edits[key], datasetId)) {
          set(state => ({
            edits: {
              ...state.edits,
              [key]: {
                ...state.edits[key],
                report: { ...state.edits[key].report, ...patch },
              },
            },
          }));
          return true;
        }
        if (get().submissions[key]?.some(item => belongs(item, datasetId))) return false;
        set(state => ({
          drafts: {
            ...state.drafts,
            [key]: {
              ...emptyReport,
              ...(!datasetId || state.drafts[key]?.datasetId === datasetId
                ? state.drafts[key]
                : {}),
              ...patch,
            },
          },
        }));
        return true;
      },
      submit: (key, savedDashboard, { artifacts } = {}) => {
        const patch = prepareStudentSubmission(get(), key, savedDashboard, {
          artifacts,
          id: uuidv4(),
          submittedAt: new Date().toISOString(),
        });
        if (!patch) return false;
        set(patch);
        return true;
      },
    }),
    { name: 'dasl.studentMissionSubmissions', storage: createJSONStorage(() => sessionStorage) }
  )
);

export const useStudentSubmissionStore = createStudentPracticeViewStore(
  liveStudentSubmissionStore,
  'submissionState'
);
