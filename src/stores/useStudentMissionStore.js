import { getLinkageDatasetReadiness } from '../pages/student/missions/linkage/missionLinkage.js';
import {
  getLinkageResultReadiness,
  getSingleDatasetSkipReadiness,
} from '../pages/student/missions/linkage/missionLinkageQuality.js';
import {
  getCurrentLinkageRun,
  getLatestLinkageRunId,
  getConfirmedLinkageRun,
  getCurrentLinkageSkip,
  getMissionLinkageKey,
  getLinkageSourceSignature,
  replaceLinkageTargetConfig,
} from '../pages/student/missions/linkage/missionLinkageState.js';
import { getMissionDatasets } from '../pages/student/missions/dataset/studentMissionDatasetData.js';
import { getMissionLinkageDatasets } from '../pages/student/missions/linkage/missionLinkageReferences.js';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData.js';
import { createStudentLinkageDataset } from '../pages/student/missions/dataset/studentGeneratedDatasets.js';
import {
  ANALYSIS_REVIEW_COLUMN,
  ANALYSIS_REVIEW_CHECK,
} from '../pages/student/missions/profiling/missionReviewScope.js';
import {
  isAnalysisReviewTarget,
  getAnalysisReviewTarget,
} from '../pages/student/missions/profiling/missionReviewScope.js';
import {
  getGovernanceReadiness,
  isGovernanceDecisionDraft,
  isGovernanceCategory,
  normalizeGovernanceDecision,
  normalizeGovernanceReview,
  captureGovernanceRegistration,
  getRegisteredGovernanceReview,
  restoreGovernanceDecision,
} from '../pages/student/missions/governance/missionGovernance.js';
import { reconcileQualityReview } from '../pages/student/missions/profiling/missionReviewReconciliation.js';
import {
  canEditQualityReview,
  getQualityEvidence,
  hasReviewTarget,
  sameQualityEvidence,
  supersedeCoveredQualityReviews,
} from '../pages/student/missions/profiling/missionReviewEvidence.js';
import {
  getReviewReadiness,
  qualityDraftContext,
  hasPendingQualityDraft,
  isCurrentQualityReview,
  findDuplicateQualityReview,
  getPendingQualityDrafts,
} from '../pages/student/missions/profiling/missionReviewState.js';
import { supportsProfilingCheck } from '../services/profiling/profilingTypes.js';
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
      studentDatasets: {},
      deleteStudentDataset: (studentId, missionId, datasetId) => {
        const state = get();
        const dataset = state.studentDatasets[studentId]?.[datasetId];
        const mission = studentMissions.find(item => item.id === missionId);
        if (
          !dataset?.active ||
          dataset.origin !== 'student-linkage' ||
          dataset.ownerRole !== 'student' ||
          dataset.ownerStudentId !== studentId ||
          dataset.missionId !== missionId ||
          !mission ||
          !['notStarted', 'inProgress'].includes(mission.status)
        )
          return false;
        set({
          studentDatasets: {
            ...state.studentDatasets,
            [studentId]: {
              ...state.studentDatasets[studentId],
              [datasetId]: { ...dataset, active: false, deletedAt: new Date().toISOString() },
            },
          },
          datasetSelections: {
            ...state.datasetSelections,
            [studentId]: Object.fromEntries(
              Object.entries(state.datasetSelections[studentId] ?? {}).map(([id, selection]) => [
                id,
                getSelectedDatasetIds(selection).includes(datasetId) ? null : selection,
              ])
            ),
          },
        });
        return true;
      },
      registerConfirmedLinkageDatasets: () => {
        const state = get();
        let generated = state.studentDatasets ?? {};
        let changed = false;
        for (const [key, workspace] of Object.entries(state.linkageWorkspaces ?? {})) {
          if (!workspace.confirmedRunId) continue;
          const [studentId, missionId] = JSON.parse(key);
          const mission = studentMissions.find(item => item.id === missionId);
          const run = state.linkageRuns[key]?.find(item => item.id === workspace.confirmedRunId);
          if (!mission || !run || !getLinkageResultReadiness(run.result, run.config).canComplete)
            continue;
          try {
            const owned = generated[studentId] ?? {};
            const dataset = createStudentLinkageDataset(
              studentId,
              mission,
              run,
              Object.values(owned)
            );
            if (owned[dataset.id]) continue;
            generated = { ...generated, [studentId]: { ...owned, [dataset.id]: dataset } };
            changed = true;
          } catch {
            /* Older results without current disclosure controls are not published. */
          }
        }
        if (changed) set({ studentDatasets: generated });
      },
      linkageWorkspaces: {},
      linkageRuns: {},
      saveLinkageDraft: (key, sourceId, config) =>
        set(state =>
          getConfirmedLinkageRun(state, key, sourceId) ||
          getCurrentLinkageSkip(state, key, sourceId)
            ? state
            : {
                linkageWorkspaces: {
                  ...state.linkageWorkspaces,
                  [key]: {
                    ...state.linkageWorkspaces[key],
                    sourceId,
                    skipped:
                      state.linkageWorkspaces[key]?.sourceId === sourceId
                        ? state.linkageWorkspaces[key]?.skipped
                        : null,
                    config: structuredClone(config),
                    tab:
                      state.linkageWorkspaces[key]?.sourceId === sourceId
                        ? state.linkageWorkspaces[key].tab
                        : 'settings',
                    activeRunId:
                      state.linkageWorkspaces[key]?.sourceId === sourceId
                        ? state.linkageWorkspaces[key].activeRunId
                        : null,
                    latestRunId:
                      state.linkageWorkspaces[key]?.sourceId === sourceId
                        ? (getLatestLinkageRunId(state, key) ?? null)
                        : null,
                  },
                },
              }
        ),
      completeLinkage: (key, sourceId) => {
        const run = getCurrentLinkageRun(get(), key, sourceId);
        if (!run || !getLinkageResultReadiness(run.result, run.config).canComplete) return false;
        const [studentId, missionId] = JSON.parse(key);
        const mission = studentMissions.find(item => item.id === missionId);
        if (!mission || !['notStarted', 'inProgress'].includes(mission.status)) return false;
        const owned = get().studentDatasets[studentId] ?? {};
        const dataset = createStudentLinkageDataset(studentId, mission, run, Object.values(owned));
        set(state => ({
          studentDatasets: {
            ...state.studentDatasets,
            [studentId]: { ...state.studentDatasets[studentId], [dataset.id]: dataset },
          },
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...state.linkageWorkspaces[key],
              confirmedRunId: run.id,
              confirmedAt: new Date().toISOString(),
              editing: false,
              editBackup: null,
              skipped: null,
              tab: 'result',
            },
          },
        }));
        return true;
      },
      skipLinkage: (key, dataset, input) => {
        const state = get();
        const [studentId, missionId] = JSON.parse(key);
        const workspace = state.linkageWorkspaces[key];
        const mission = studentMissions.find(item => item.id === missionId);
        if (
          !mission ||
          !['notStarted', 'inProgress'].includes(mission.status) ||
          !getMissionDatasets(missionId, [dataset], studentId, get().studentDatasets).some(
            item => item.id === dataset.id && item.currentVersionId === dataset.currentVersionId
          ) ||
          workspace?.config?.datasetIds?.length !== 1 ||
          workspace.config.datasetIds[0] !== dataset.id ||
          input.id !== dataset.id ||
          !getSingleDatasetSkipReadiness(input).allowed
        )
          return false;
        const readiness = getLinkageDatasetReadiness(dataset, studentId, missionId, state);
        if (
          !readiness.allowed ||
          input.fingerprint !== readiness.fingerprint ||
          state.linkageSelections[studentId]?.[missionId]?.[dataset.id] !== readiness.fingerprint ||
          workspace.sourceId !== getLinkageSourceSignature([input])
        )
          return false;
        const skipped = {
          status: 'skipped',
          sourceId: workspace.sourceId,
          datasetId: dataset.id,
          datasetName: input.name,
          fingerprint: readiness.fingerprint,
          savedAt: new Date().toISOString(),
        };
        set({
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...workspace,
              skipped,
              activeRunId: null,
              latestRunId: null,
              confirmedRunId: null,
              editing: false,
              editBackup: null,
              tab: 'result',
            },
          },
        });
        return true;
      },
      resumeSkippedLinkage: key =>
        set(state => ({
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: { ...state.linkageWorkspaces[key], skipped: null, tab: 'settings' },
          },
        })),
      beginLinkageEdit: key => {
        const old = get().linkageWorkspaces[key];
        if (!old?.confirmedRunId || old.editing) return false;
        const [studentId, missionId] = JSON.parse(key);
        set(state => ({
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...old,
              editing: true,
              editBackup: {
                sourceId: old.sourceId,
                config: structuredClone(old.config),
                activeRunId: old.activeRunId,
                latestRunId: old.latestRunId ?? old.activeRunId,
                selection: structuredClone(get().linkageSelections[studentId]?.[missionId] ?? {}),
              },
              tab: 'settings',
            },
          },
        }));
        return true;
      },
      cancelLinkageEdit: key => {
        const old = get().linkageWorkspaces[key];
        if (!old?.editing || !old.editBackup) return false;
        const [studentId, missionId] = JSON.parse(key);
        const { selection, ...backup } = structuredClone(old.editBackup);
        set(state => ({
          ...(selection
            ? {
                linkageSelections: {
                  ...state.linkageSelections,
                  [studentId]: { ...state.linkageSelections[studentId], [missionId]: selection },
                },
              }
            : {}),
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...old,
              ...backup,
              editing: false,
              editBackup: null,
              tab: 'result',
            },
          },
        }));
        return true;
      },
      setLinkagePreviewDataset: (key, datasetId) => {
        if (typeof datasetId !== 'string') return;
        set(state => ({
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: { ...state.linkageWorkspaces[key], previewDatasetId: datasetId },
          },
        }));
      },
      setLinkageTab: (key, tab) => {
        if (!['source', 'settings', 'result', 'history'].includes(tab)) return;
        set(state => ({
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: { ...state.linkageWorkspaces[key], tab },
          },
        }));
      },
      saveLinkageRun: (key, run) => {
        if (
          !run.id ||
          !['success', 'error'].includes(run.status) ||
          (run.status === 'success' && !run.result)
        )
          return false;
        const state = get();
        if (state.linkageRuns[key]?.some(item => item.id === run.id)) return false;
        set({
          linkageRuns: {
            ...state.linkageRuns,
            [key]: [...(state.linkageRuns[key] ?? []), structuredClone(run)],
          },
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...state.linkageWorkspaces[key],
              sourceId: run.sourceId,
              skipped: null,
              config: structuredClone(run.config),
              activeRunId:
                run.status === 'success' ? run.id : state.linkageWorkspaces[key]?.activeRunId,
              latestRunId: run.id,
              tab: run.status === 'success' ? 'result' : 'settings',
            },
          },
        });
        return true;
      },
      linkageSelections: {},
      replaceLinkageTarget: (studentId, missionId, previousId, dataset) => {
        const state = get();
        const mission = studentMissions.find(item => item.id === missionId);
        if (
          !mission ||
          !['notStarted', 'inProgress'].includes(mission.status) ||
          !getMissionLinkageDatasets(
            getMissionDatasets(missionId, [dataset], studentId, get().studentDatasets),
            missionId
          ).some(
            item => item.id === dataset.id && item.currentVersionId === dataset.currentVersionId
          )
        )
          return false;
        const key = getMissionLinkageKey(studentId, missionId);
        const workspace = state.linkageWorkspaces[key];
        if (!workspace || getConfirmedLinkageRun(state, key, workspace.sourceId)) return false;
        const saved = state.linkageSelections[studentId]?.[missionId] ?? {};
        if (!saved[previousId]) return false;
        const readiness = getLinkageDatasetReadiness(dataset, studentId, missionId, state);
        if (!readiness.allowed) return false;
        const config = replaceLinkageTargetConfig(workspace.config, previousId, dataset.id);
        if (!config) return false;
        const selection = Object.fromEntries(
          Object.entries(saved)
            .filter(([id]) => id !== dataset.id)
            .map(([id, fingerprint]) =>
              id === previousId ? [dataset.id, readiness.fingerprint] : [id, fingerprint]
            )
        );
        if (config.datasetIds.some(id => !selection[id])) return false;
        const sourceId = getLinkageSourceSignature(
          config.datasetIds.map(id => ({ id, fingerprint: selection[id] }))
        );
        set({
          linkageSelections: {
            ...state.linkageSelections,
            [studentId]: { ...state.linkageSelections[studentId], [missionId]: selection },
          },
          linkageWorkspaces: {
            ...state.linkageWorkspaces,
            [key]: {
              ...workspace,
              sourceId,
              config: structuredClone(config),
              activeRunId: null,
              latestRunId: null,
              tab: 'settings',
            },
          },
        });
        return true;
      },
      selectLinkageDataset: (studentId, missionId, dataset, selected) => {
        const mission = studentMissions.find(item => item.id === missionId);
        if (
          !mission ||
          !['notStarted', 'inProgress'].includes(mission.status) ||
          !getMissionLinkageDatasets(
            getMissionDatasets(missionId, [dataset], studentId, get().studentDatasets),
            missionId
          ).some(
            item => item.id === dataset.id && item.currentVersionId === dataset.currentVersionId
          )
        )
          return false;
        const readiness = getLinkageDatasetReadiness(dataset, studentId, missionId, get());
        if (selected && !readiness.allowed) return false;
        set(state => {
          const selection = { ...state.linkageSelections[studentId]?.[missionId] };
          if (selected) selection[dataset.id] = readiness.fingerprint;
          else delete selection[dataset.id];
          return {
            linkageSelections: {
              ...state.linkageSelections,
              [studentId]: { ...state.linkageSelections[studentId], [missionId]: selection },
            },
          };
        });
        return true;
      },
      preprocessingSessions: {},
      preprocessingConditionHistory: {},
      savePreprocessingSession: (key, session) =>
        set(state => {
          const old = state.preprocessingSessions[key];
          const previous = old?.sourceId === session.sourceId ? old : null;
          const operations = structuredClone(session.operations);
          const next = {
            ...previous,
            ...session,
            operations,
            editing: session.completed ? false : Boolean(previous?.editing),
            editor: null,
            registered: session.completed
              ? { operations: structuredClone(operations) }
              : (previous?.registered ?? null),
          };
          delete next.archivePrevious;
          const bank = [...(state.preprocessingConditionHistory[key] ?? [])];
          if (
            old &&
            (old.sourceId !== session.sourceId || session.archivePrevious) &&
            !bank.some(
              item =>
                item.sourceId === old.sourceId &&
                JSON.stringify(item.operations) === JSON.stringify(old.operations)
            )
          )
            bank.push({
              sourceId: old.sourceId,
              operations: structuredClone(old.operations),
              savedAt: new Date().toISOString(),
            });
          return {
            preprocessingSessions: { ...state.preprocessingSessions, [key]: next },
            preprocessingConditionHistory: { ...state.preprocessingConditionHistory, [key]: bank },
          };
        }),
      beginPreprocessingEdit: (key, sourceId, editor = null) => {
        const old = get().preprocessingSessions[key];
        if (!old || old.sourceId !== sourceId) return false;
        set(state => ({
          preprocessingSessions: {
            ...state.preprocessingSessions,
            [key]: {
              ...old,
              editing: true,
              completed: false,
              editor: structuredClone(editor),
              registered:
                old.registered ??
                (old.completed ? { operations: structuredClone(old.operations) } : null),
            },
          },
        }));
        return true;
      },
      updatePreprocessingEditor: (key, editor) => {
        const old = get().preprocessingSessions[key];
        if (!old?.editing) return;
        set(state => ({
          preprocessingSessions: {
            ...state.preprocessingSessions,
            [key]: { ...old, editor: structuredClone(editor) },
          },
        }));
      },
      cancelPreprocessingEdit: key => {
        const old = get().preprocessingSessions[key];
        if (!old?.editing) return;
        const operations = old.registered?.operations ?? old.operations;
        set(state => ({
          preprocessingSessions: {
            ...state.preprocessingSessions,
            [key]: {
              ...old,
              operations: structuredClone(operations),
              completed: Boolean(old.registered),
              editing: false,
              editor: null,
            },
          },
        }));
      },
      governanceDecisionHistory: {},
      datasetSelections: {},
      profilingRuns: {},
      governanceReviews: {},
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
        const result = get().profilingRuns[key];
        if (result?.id !== draft.runId) return;
        draft = {
          ...draft,
          ...(isAnalysisReviewTarget(draft.column, draft.type)
            ? getAnalysisReviewTarget(result)
            : {}),
          evidence: draft.evidence ?? getQualityEvidence(result, draft.column, draft.type),
        };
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
        const analysis = isAnalysisReviewTarget(target.column, target.type);
        const column = target.column ?? current?.column ?? result.columns[0];
        const profile = result.profiles.find(item => item.name === column);
        if (!analysis && !profile) return;
        const checks = (analysis ? ['analysis'] : (profile.checks ?? result.checks)).filter(check =>
          supportsProfilingCheck(profile, check)
        );
        if (!checks.length) return;
        const requested = target.type ?? current?.type;
        const type = checks.includes(requested) ? requested : checks[0];
        const next = {
          runId: result.id,
          column,
          type,
          ...(analysis ? getAnalysisReviewTarget(result) : {}),
          notes: '',
          judgment: '',
          evidence: getQualityEvidence(result, column, type),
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
      resumeQualityReviewDraft: (key, context) => {
        const state = get();
        const draft = getPendingQualityDrafts(
          state.profilingRuns[key],
          state.qualityReviewDrafts[key],
          state.qualityReviewDraftBank[key]
        ).find(item => qualityDraftContext(item) === context);
        if (
          !draft ||
          draft.runId !== state.profilingRuns[key]?.id ||
          !hasReviewTarget(state.profilingRuns[key], draft.column, draft.type)
        )
          return false;
        const current = state.qualityReviewDrafts[key];
        const bank = { ...state.qualityReviewDraftBank[key] };
        if (current?.runId === draft.runId) bank[qualityDraftContext(current)] = current;
        set({
          qualityReviewDraftBank: { ...state.qualityReviewDraftBank, [key]: bank },
          qualityReviewDrafts: { ...state.qualityReviewDrafts, [key]: draft },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        });
        return true;
      },
      discardQualityReviewDraft: (key, context) => {
        const state = get();
        const active = state.qualityReviewDrafts[key];
        const bank = { ...state.qualityReviewDraftBank[key] };
        delete bank[context];
        // Remove a discarded normal draft from edit-session backups too.
        function clean(draft) {
          if (!draft) return draft;
          if (qualityDraftContext(draft) === context)
            return draft.previousDraft
              ? clean(draft.previousDraft)
              : {
                  runId: draft.runId,
                  column: draft.column,
                  type: draft.type,
                  notes: '',
                  judgment: '',
                };
          return draft.previousDraft
            ? { ...draft, previousDraft: clean(draft.previousDraft) }
            : draft;
        }
        Object.keys(bank).forEach(id => {
          bank[id] = clean(bank[id]);
        });
        set({
          qualityReviewDraftBank: { ...state.qualityReviewDraftBank, [key]: bank },
          qualityReviewDrafts: { ...state.qualityReviewDrafts, [key]: clean(active) },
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
          draftBank: state.qualityReviewDraftBank[key],
        });
        if (!readiness.canComplete) return false;
        set({ profilingReviews: { ...state.profilingReviews, [key]: { runId } } });
        return true;
      },
      saveProfilingRun: (key, result) => {
        const state = get();
        const reconciled = reconcileQualityReview({
          previous: state.profilingRuns[key],
          result,
          issues: state.qualityIssues[key],
          activeDraft: state.qualityReviewDrafts[key],
          draftBank: state.qualityReviewDraftBank[key],
          completed: state.profilingReviews[key],
        });
        let preprocessing = state.preprocessingSessions[key];
        if (preprocessing && state.profilingRuns[key]) {
          const previous = state.profilingRuns[key];
          try {
            const signature = JSON.parse(preprocessing.sourceId);
            const evidence = getQualityEvidence(
              result,
              ANALYSIS_REVIEW_COLUMN,
              ANALYSIS_REVIEW_CHECK
            );
            if (
              signature[3] === previous.id &&
              previous.versionId === result.versionId &&
              previous.fileAssetId === result.fileAssetId &&
              sameQualityEvidence(
                getQualityEvidence(previous, ANALYSIS_REVIEW_COLUMN, ANALYSIS_REVIEW_CHECK),
                evidence
              )
            ) {
              signature[3] = evidence;
              preprocessing = { ...preprocessing, sourceId: JSON.stringify(signature) };
            }
          } catch {
            /* Unrecognized sessions remain stale and cannot complete the stage. */
          }
        }
        set({
          preprocessingSessions: {
            ...state.preprocessingSessions,
            ...(preprocessing ? { [key]: preprocessing } : {}),
          },
          profilingRuns: { ...state.profilingRuns, [key]: result },
          profilingDrafts: {
            ...state.profilingDrafts,
            [key]: { columns: result.columns, checks: result.checks },
          },
          profilingReviews: { ...state.profilingReviews, [key]: reconciled.review },
          qualityIssues: { ...state.qualityIssues, [key]: reconciled.issues },
          qualityReviewDrafts: { ...state.qualityReviewDrafts, [key]: reconciled.activeDraft },
          qualityReviewDraftBank: { ...state.qualityReviewDraftBank, [key]: reconciled.draftBank },
          qualityReviewSessions: {
            ...state.qualityReviewSessions,
            [key]: reconciled.started ? result.id : null,
          },
        });
      },
      addQualityIssue: (key, issue) => {
        const state = get();
        if (
          issue.runId !== state.profilingRuns[key]?.id ||
          issue.versionId !== state.profilingRuns[key]?.versionId
        )
          return false;
        issue = {
          ...issue,
          ...(isAnalysisReviewTarget(issue.column, issue.type)
            ? getAnalysisReviewTarget(state.profilingRuns[key])
            : {}),
          evidence: getQualityEvidence(state.profilingRuns[key], issue.column, issue.type),
          validatedRunId: state.profilingRuns[key]?.id,
          validatedVersionId: state.profilingRuns[key]?.versionId,
          reviewState: 'valid',
        };
        if (
          !isCurrentQualityReview(issue, state.profilingRuns[key]) ||
          findDuplicateQualityReview(state.qualityIssues[key], issue) ||
          state.qualityIssues[key]?.some(item => item.id === issue.id)
        )
          return false;
        set(state => ({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: supersedeCoveredQualityReviews(
              [...(state.qualityIssues[key] ?? []), issue],
              state.profilingRuns[key]
            ),
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        }));
        return true;
      },
      beginQualityIssueEdit: (key, issueId) => {
        const state = get();
        const run = state.profilingRuns[key];
        const issue = state.qualityIssues[key]?.find(item => item.id === issueId);
        if (!issue || !canEditQualityReview(issue, run)) return false;
        const current = state.qualityReviewDrafts[key];
        if (current?.runId === run.id && current.editingIssueId === issueId) return true;
        const previousDraft = current?.editingIssueId ? current.previousDraft : current;
        set({
          profilingReviews: { ...state.profilingReviews, [key]: null },
          qualityReviewDraftBank: {
            ...state.qualityReviewDraftBank,
            [key]: {
              ...state.qualityReviewDraftBank[key],
              ...(current?.runId === run.id ? { [qualityDraftContext(current)]: current } : {}),
            },
          },
          qualityReviewDrafts: {
            ...state.qualityReviewDrafts,
            [key]: {
              runId: run.id,
              editingIssueId: issue.id,
              column: issue.column,
              type: issue.type,
              ...(isAnalysisReviewTarget(issue.column, issue.type)
                ? getAnalysisReviewTarget(run)
                : {}),
              judgment: issue.judgment ?? '',
              notes: issue.notes,
              evidence: issue.evidence ?? getQualityEvidence(run, issue.column, issue.type),
              basisChanged: !sameQualityEvidence(
                issue.evidence ?? getQualityEvidence(run, issue.column, issue.type),
                getQualityEvidence(run, issue.column, issue.type)
              ),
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
            [key]: (draft.previousDraft &&
              state.qualityReviewDraftBank[key]?.[qualityDraftContext(draft.previousDraft)]) ??
              draft.previousDraft ?? { runId: draft.runId, notes: '', judgment: '' },
          },
        });
      },
      updateQualityIssue: (key, issueId, changes) => {
        const state = get();
        const run = state.profilingRuns[key];
        const issue = state.qualityIssues[key]?.find(item => item.id === issueId);
        if (changes.runId !== run?.id || changes.versionId !== run?.versionId) return false;
        changes = {
          ...changes,
          ...(isAnalysisReviewTarget(changes.column, changes.type)
            ? getAnalysisReviewTarget(run)
            : {}),
          evidence: getQualityEvidence(run, changes.column, changes.type),
          validatedRunId: run?.id,
          validatedVersionId: run?.versionId,
          reviewState: 'valid',
        };
        if (
          !issue ||
          !run ||
          !canEditQualityReview(issue, run) ||
          !isCurrentQualityReview(changes, run) ||
          findDuplicateQualityReview(state.qualityIssues[key], changes, issueId)
        )
          return false;
        set({
          qualityIssues: {
            ...state.qualityIssues,
            [key]: supersedeCoveredQualityReviews(
              state.qualityIssues[key].map(item =>
                item.id === issueId ? { ...item, ...changes, id: item.id } : item
              ),
              run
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
          qualityReviewDraftBank: {
            ...state.qualityReviewDraftBank,
            [key]: Object.fromEntries(
              Object.entries(state.qualityReviewDraftBank[key] ?? {}).filter(
                ([, draft]) => draft.editingIssueId !== issueId
              )
            ),
          },
          profilingReviews: { ...state.profilingReviews, [key]: null },
        }));
      },
      saveGovernanceClassification: (key, { versionId, fileAssetId, columns, column, value }) => {
        if (
          !versionId ||
          !fileAssetId ||
          !Array.isArray(columns) ||
          !columns.includes(column) ||
          (value !== '' && !isGovernanceCategory(value))
        )
          return false;
        set(state => {
          const saved = normalizeGovernanceReview(state.governanceReviews[key]?.[versionId]);
          const sameSource =
            saved?.fileAssetId === fileAssetId &&
            saved.columns.length === columns.length &&
            saved.columns.every((name, index) => name === columns[index]);
          if (sameSource && saved.classifications[column] === value) return state;
          const review = {
            ...(sameSource ? saved : {}),
            registered: sameSource ? getRegisteredGovernanceReview(saved) : null,
            versionId,
            fileAssetId,
            columns: [...columns],
            classifications: { ...(sameSource ? saved.classifications : {}), [column]: value },
            completed: false,
          };
          return {
            governanceReviews: {
              ...state.governanceReviews,
              [key]: { ...state.governanceReviews[key], [versionId]: review },
            },
          };
        });
        return true;
      },
      saveGovernanceDecision: (key, { versionId, fileAssetId, columns, decision }) => {
        if (
          !versionId ||
          !fileAssetId ||
          !Array.isArray(columns) ||
          !columns.length ||
          !isGovernanceDecisionDraft(decision)
        )
          return false;
        decision = normalizeGovernanceDecision(decision);
        set(state => {
          const saved = normalizeGovernanceReview(state.governanceReviews[key]?.[versionId]);
          const sameSource =
            saved?.fileAssetId === fileAssetId &&
            saved.columns.length === columns.length &&
            saved.columns.every((column, index) => column === columns[index]);
          if (sameSource && JSON.stringify(saved.decision) === JSON.stringify(decision))
            return state;
          const review = {
            ...(sameSource ? saved : {}),
            registered: sameSource ? getRegisteredGovernanceReview(saved) : null,
            versionId,
            fileAssetId,
            columns: [...columns],
            classifications: sameSource ? saved.classifications : {},
            decision: { ...decision, allowedUses: [...new Set(decision.allowedUses)] },
            completed: false,
          };
          return {
            governanceReviews: {
              ...state.governanceReviews,
              [key]: { ...state.governanceReviews[key], [versionId]: review },
            },
          };
        });
        return true;
      },
      beginGovernanceReviewEdit: (key, { versionId, fileAssetId, columns }) => {
        const state = get();
        const saved = normalizeGovernanceReview(state.governanceReviews[key]?.[versionId]);
        const registered = getRegisteredGovernanceReview(saved);
        if (
          !saved ||
          !registered ||
          saved.fileAssetId !== fileAssetId ||
          saved.columns.length !== columns.length ||
          saved.columns.some((column, index) => column !== columns[index])
        )
          return false;
        set({
          governanceReviews: {
            ...state.governanceReviews,
            [key]: {
              ...state.governanceReviews[key],
              [versionId]: { ...saved, registered, editing: true, completed: false },
            },
          },
        });
        return true;
      },
      cancelGovernanceReviewEdit: (key, { versionId, fileAssetId, columns }) => {
        const state = get();
        const saved = normalizeGovernanceReview(state.governanceReviews[key]?.[versionId]);
        if (
          !saved ||
          saved.fileAssetId !== fileAssetId ||
          saved.columns.length !== columns.length ||
          saved.columns.some((column, index) => column !== columns[index])
        )
          return false;
        set({
          governanceReviews: {
            ...state.governanceReviews,
            [key]: {
              ...state.governanceReviews[key],
              [versionId]: restoreGovernanceDecision(saved),
            },
          },
        });
        return true;
      },
      completeGovernanceReview: (key, { versionId, fileAssetId, columns }) => {
        const state = get();
        const review = normalizeGovernanceReview(state.governanceReviews[key]?.[versionId]);
        if (
          !review ||
          review.fileAssetId !== fileAssetId ||
          review.columns.length !== columns.length ||
          review.columns.some((name, index) => name !== columns[index]) ||
          !getGovernanceReadiness(review).canComplete
        )
          return false;
        const registration = captureGovernanceRegistration(review);
        const history = [...(state.governanceDecisionHistory[key] ?? [])];
        const previous = getRegisteredGovernanceReview(review);
        const source = { versionId, fileAssetId, columns: [...columns] };
        if (!history.length && previous)
          history.push({
            id: crypto.randomUUID(),
            ...source,
            actorId: (() => {
              try {
                return JSON.parse(key)[0];
              } catch {
                return '';
              }
            })(),
            savedAt: null,
            before: null,
            after: structuredClone(previous),
          });
        const latest = history.at(-1);
        if (
          !latest ||
          latest.versionId !== versionId ||
          latest.fileAssetId !== fileAssetId ||
          JSON.stringify(latest.after) !== JSON.stringify(registration)
        )
          history.push({
            id: crypto.randomUUID(),
            ...source,
            actorId: (() => {
              try {
                return JSON.parse(key)[0];
              } catch {
                return '';
              }
            })(),
            savedAt: new Date().toISOString(),
            before: previous ? structuredClone(previous) : null,
            after: structuredClone(registration),
          });
        set({
          governanceDecisionHistory: { ...state.governanceDecisionHistory, [key]: history },
          governanceReviews: {
            ...state.governanceReviews,
            [key]: {
              ...state.governanceReviews[key],
              [versionId]: {
                ...review,
                registered: registration,
                editing: false,
                completed: true,
              },
            },
          },
        });
        return true;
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
      onRehydrateStorage: () => state => state?.registerConfirmedLinkageDatasets(),
      version: 3,
      migrate: (state, version) => {
        const next = {
          ...state,
          governanceReviews: Object.fromEntries(
            Object.entries(state.governanceReviews ?? {}).map(([key, versions]) => [
              key,
              Object.fromEntries(
                Object.entries(versions).map(([versionId, review]) => [
                  versionId,
                  normalizeGovernanceReview(review),
                ])
              ),
            ])
          ),
        };
        if (version >= 2) return next;
        return {
          ...next,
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
            Object.entries(state.profilingRuns ?? {}).filter(
              ([, result]) => result.scope === 'full'
            )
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
        };
      },
    }
  )
);
