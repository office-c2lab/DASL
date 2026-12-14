import { getProfessorPracticeRows } from './practiceProgress.js';
import { getMissionDatasets } from '../../../student/missions/dataset/studentMissionDatasetData.js';

export function getPracticeInspection(data, actor, studentId, missionId, work = {}) {
  const key = JSON.stringify([studentId, missionId]);
  const submission = work.submissionState?.submissions?.[key]?.[0];
  const row = getProfessorPracticeRows(data, actor, () =>
    submission
      ? { status: 'submitted', hasSubmission: true, submittedAt: submission.submittedAt }
      : null
  ).find(item => item.student.id === studentId && item.mission.id === missionId);
  if (!row) return null;
  const checkpoint = data.studentPracticeSnapshots?.[key];
  const {
    missionState = {},
    analysisState = {},
    dashboardState = {},
    submissionState = {},
  } = checkpoint?.work ?? work;
  const selection = missionState.datasetSelections?.[studentId]?.[missionId];
  const ids = new Set(
    Array.isArray(selection) ? selection : typeof selection === 'string' ? [selection] : []
  );
  for (const field of [
    'profilingRuns',
    'qualityIssues',
    'qualityReviewDrafts',
    'governanceReviews',
    'preprocessingSessions',
  ]) {
    for (const storedKey of Object.keys(missionState[field] ?? {})) {
      try {
        const parts = JSON.parse(storedKey);
        if (
          Array.isArray(parts) &&
          parts.length === 3 &&
          parts[0] === studentId &&
          parts[1] === missionId
        )
          ids.add(parts[2]);
      } catch {
        /* Ignore unrelated legacy keys. */
      }
    }
  }
  const knownDatasets = new Map(
    [
      ...getMissionDatasets(missionId, data.datasets, studentId, missionState.studentDatasets),
      ...data.datasets,
      ...Object.values(missionState.studentDatasets?.[studentId] ?? {}).filter(
        dataset => dataset.missionId === missionId && dataset.ownerStudentId === studentId
      ),
    ].map(dataset => [dataset.id, dataset])
  );
  const datasets = [...ids].map(id => {
    const storageKey = JSON.stringify([studentId, missionId, id]);
    const dataset = knownDatasets.get(id);
    return {
      id,
      dataset,
      name: dataset?.name ?? id,
      profiling: missionState.profilingRuns?.[storageKey],
      qualityIssues: missionState.qualityIssues?.[storageKey] ?? [],
      qualityDraft: missionState.qualityReviewDrafts?.[storageKey],
      governance: missionState.governanceReviews?.[storageKey] ?? {},
      preprocessing: missionState.preprocessingSessions?.[storageKey],
    };
  });
  const submissions = submissionState.submissions?.[key] ?? [];
  const reportDraft =
    submissionState.edits?.[key] ??
    submissionState.revisions?.[key] ??
    (!submissions.length && submissionState.drafts?.[key]
      ? { report: submissionState.drafts[key], savedDashboard: dashboardState.saved?.[key] }
      : null);
  return {
    row,
    savedAt: checkpoint?.savedAt,
    savedStep: checkpoint?.step,
    datasets,
    linkageRuns: missionState.linkageRuns?.[key] ?? [],
    linkageWorkspace: missionState.linkageWorkspaces?.[key],
    analysisRuns: analysisState.runs?.[key] ?? [],
    analysisCompletion: analysisState.completions?.[key],
    savedDashboard: dashboardState.saved?.[key],
    draftDashboard: dashboardState.drafts?.[key],
    submissions,
    reportDraft,
    legacyResult: (data.auxiliary?.results ?? [])
      .filter(result => result.studentId === studentId && result.missionId === missionId)
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))[0],
  };
}

export function getInspectionSource(dataset, session, profiling) {
  if (!dataset) return null;
  let versionId = profiling?.versionId ?? dataset.currentVersionId;
  let fileAssetId = profiling?.fileAssetId;
  let expectedColumns;
  if (session) {
    try {
      const signature = JSON.parse(session.sourceId);
      if (!Array.isArray(signature) || signature.length < 3) return null;
      [versionId, fileAssetId] = signature;
      expectedColumns = signature[2];
    } catch {
      return null;
    }
  }
  const version = dataset.versions.find(item => item.id === versionId);
  if (
    !version ||
    (fileAssetId && fileAssetId !== version.fileAssetId) ||
    (expectedColumns && JSON.stringify(expectedColumns) !== JSON.stringify(version.columns))
  )
    return null;
  return { ...dataset, currentVersionId: version.id };
}
