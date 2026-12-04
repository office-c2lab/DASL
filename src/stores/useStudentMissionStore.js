import {
  getReviewReadiness,
  qualityDraftContext,
  hasPendingQualityDraft,
  isCurrentQualityReview,
} from '../pages/student/missions/missionReviewState.js';
import { supportsProfilingCheck } from '../pages/student/missions/profilingTypes.js';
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
      qualityReviewSessions: {},
      qualityReviewDrafts: {},
      qualityReviewDraftBank: {},
      qualityReviewSummaries: {},
      startQualityReview: (key, runId) => {
        if (!runId || get().profilingRuns[key]?.id !== runId) return;
        set(state => ({ qualityReviewSessions: { ...state.qualityReviewSessions, [key]: runId } }));
      },
      saveQualityReviewDraft: (key, draft) => {
        if (get().profilingRuns[key]?.id !== draft.runId) return;
        set(state => ({
          qualityReviewDrafts: { ...state.qualityReviewDrafts, [key]: draft },
          qualityReviewDraftBank: {
            ...state.qualityReviewDraftBank,
            [key]: {
              ...state.qualityReviewDraftBank[key],
              [qualityDraftContext(draft)]: draft,
            },
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        }));
      },
      switchQualityReviewTarget: (key, target) => {
        const state = get();
        const result = state.profilingRuns[key];
        if (!result) return;
        const current =
          state.qualityReviewDrafts[key]?.runId === result.id
            ? state.qualityReviewDrafts[key]
            : null;
        const column = target.column ?? current?.column ?? result.columns[0];
        const profile = result.profiles.find(item => item.name === column);
        if (!profile) return;
        const checks = (profile.checks ?? result.checks).filter(check =>
          supportsProfilingCheck(profile, check)
        );
        if (!checks.length) return;
        const requested = target.type ?? current?.type;
        const type = checks.includes(requested) ? requested : checks[0];
        const next = {
          runId: result.id,
          column,
          type,
          notes: '',
          judgment: '',
          ...(current?.editingIssueId
            ? { editingIssueId: current.editingIssueId, previousDraft: current.previousDraft }
            : {}),
        };
        const bank = { ...state.qualityReviewDraftBank[key] };
        if (current) bank[qualityDraftContext(current)] = current;
        const restored = bank[qualityDraftContext(next)] ?? next;
        set({
          qualityReviewDraftBank: { ...state.qualityReviewDraftBank, [key]: bank },
          qualityReviewDrafts: { ...state.qualityReviewDrafts, [key]: restored },
          ...(hasPendingQualityDraft(restored)
            ? { profilingReviews: { ...state.profilingReviews, [key]: null } }
            : {}),
        });
      },
      saveProfilingDraft: (key, draft) =>
        set(state => ({
          profilingDrafts: { ...state.profilingDrafts, [key]: draft },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      completeProfilingReview: (key, runId) => {
        const state = get();
        const result = state.profilingRuns[key];
        if (!runId || result?.id !== runId) return false;
        const readiness = getReviewReadiness({
          result,
          conditions: state.profilingDrafts[key],
          issues: state.qualityIssues[key],
          activeDraft: state.qualityReviewDrafts[key],
        });
        if (!readiness.canComplete) return false;
        set({ profilingReviews: { ...state.profilingReviews, [key]: { runId } } });
        return true;
      },
      saveProfilingRun: (key, result) =>
        set(state => ({
          profilingRuns: { ...state.profilingRuns, [key]: result },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        })),
      addQualityIssue: (key, issue) => {
        if (!isCurrentQualityReview(issue, get().profilingRuns[key])) return false;
        set(state => ({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: [...(state.qualityIssues[key] ?? []), issue],
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        }));
        return true;
      },
      beginQualityIssueEdit: (key, issueId) => {
        const state = get();
        const run = state.profilingRuns[key];
        const issue = state.qualityIssues[key]?.find(item => item.id === issueId);
        if (!issue || !run || issue.runId !== run.id) return false;
        const current = state.qualityReviewDrafts[key];
        const previousDraft = current?.editingIssueId ? current.previousDraft : current;
        set({
          qualityReviewDrafts: {
            ...state.qualityReviewDrafts,
            [key]: {
              runId: run.id,
              editingIssueId: issue.id,
              column: issue.column,
              type: issue.type,
              judgment: issue.judgment ?? '',
              notes: issue.notes,
              previousDraft: previousDraft?.runId === run.id ? previousDraft : null,
            },
          },
        });
        return true;
      },
      cancelQualityIssueEdit: key => {
        const state = get();
        const draft = state.qualityReviewDrafts[key];
        if (!draft?.editingIssueId) return;
        set({
          qualityReviewDraftBank: {
            ...state.qualityReviewDraftBank,
            [key]: Object.fromEntries(
              Object.entries(state.qualityReviewDraftBank[key] ?? {}).filter(
                ([, saved]) => saved.editingIssueId !== draft.editingIssueId
              )
            ),
          },
          qualityReviewDrafts: {
            ...state.qualityReviewDrafts,
            [key]: draft.previousDraft ?? { runId: draft.runId, notes: '', judgment: '' },
          },
        });
      },
      updateQualityIssue: (key, issueId, changes) => {
        const state = get();
        const run = state.profilingRuns[key];
        const issue = state.qualityIssues[key]?.find(item => item.id === issueId);
        if (!issue || !run || issue.runId !== run.id || !isCurrentQualityReview(changes, run))
          return false;
        set({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: state.qualityIssues[key].map(item =>
              item.id === issueId ? { ...item, ...changes, id: item.id } : item
            ),
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        });
        return true;
      },
      removeQualityIssue: (key, issueId) => {
        if (get().qualityReviewDrafts[key]?.editingIssueId === issueId)
          get().cancelQualityIssueEdit(key);
        set(state => ({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: (state.qualityIssues[key] ?? []).filter(issue => issue.id !== issueId),
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        }));
      },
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
