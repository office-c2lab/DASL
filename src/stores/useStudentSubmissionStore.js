import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  getSubmissionError,
  getSubmissionTitle,
} from '../pages/student/missions/submission/missionSubmission.js';

export const useStudentSubmissionStore = create(
  persist(
    (set, get) => ({
      drafts: {},
      submissions: {},
      edits: {},
      revisions: {},
      beginEdit: (key, savedDashboard) => {
        const state = get();
        const base = state.revisions[key] ?? state.submissions[key]?.[0];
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
        if (get().edits[key]) {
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
        if (get().submissions[key]?.length) return false;
        set(state => ({
          drafts: {
            ...state.drafts,
            [key]: {
              interpretation: '',
              implications: '',
              ...state.drafts[key],
              ...patch,
            },
          },
        }));
        return true;
      },
      submit: (key, savedDashboard) => {
        const state = get();
        const revision = state.revisions[key];
        const report = revision?.report ?? state.drafts[key];
        const resultDashboard = revision?.savedDashboard ?? savedDashboard;
        if (
          state.edits[key] ||
          (state.submissions[key]?.length && !revision) ||
          getSubmissionError(report, resultDashboard)
        )
          return false;
        const submission = {
          id: crypto.randomUUID(),
          title: getSubmissionTitle({ savedDashboard: resultDashboard }),
          submittedAt: new Date().toISOString(),
          report: structuredClone(report),
          savedDashboard: structuredClone(resultDashboard),
        };
        set({
          submissions: {
            ...state.submissions,
            [key]: [submission, ...(state.submissions[key] ?? [])],
          },
          revisions: Object.fromEntries(
            Object.entries(state.revisions).filter(([id]) => id !== key)
          ),
          drafts: { ...state.drafts, [key]: structuredClone(report) },
        });
        return true;
      },
    }),
    { name: 'dasl.studentMissionSubmissions', storage: createJSONStorage(() => sessionStorage) }
  )
);
