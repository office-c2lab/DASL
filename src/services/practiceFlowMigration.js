import { normalizeGovernanceReview } from '../pages/student/missions/governance/missionGovernance.js';

const retiredFields = new Set([
  'linkageSelections',
  'linkageRuns',
  'linkageWorkspaces',
  'studentDatasets',
]);

export function removeRetiredPracticeState(state = {}) {
  return Object.fromEntries(
    Object.entries(state)
      .filter(([field]) => !retiredFields.has(field))
      .map(([field, value]) => [
        field,
        field === 'datasetSelections'
          ? Object.fromEntries(
              Object.entries(value ?? {}).map(([studentId, missions]) => [
                studentId,
                Object.fromEntries(
                  Object.entries(missions).map(([missionId, selection]) => [
                    missionId,
                    JSON.stringify(selection)?.includes('student-linkage:') ? null : selection,
                  ])
                ),
              ])
            )
          : field === 'governanceReviews'
            ? Object.fromEntries(
                Object.entries(value ?? {})
                  .filter(([key]) => !key.includes('student-linkage:'))
                  .map(([key, versions]) => [
                    key,
                    Object.fromEntries(
                      Object.entries(versions).map(([versionId, review]) => [
                        versionId,
                        normalizeGovernanceReview(review),
                      ])
                    ),
                  ])
              )
            : value && typeof value === 'object' && !Array.isArray(value)
              ? Object.fromEntries(
                  Object.entries(value).filter(([key]) => !key.includes('student-linkage:'))
                )
              : value,
      ])
  );
}

export function removeLinkageDomainData(data) {
  if (data.practiceFlowVersion === 2) return data;
  const progress = value =>
    value
      ? {
          ...value,
          completedSteps: ['submitted', 'reviewed'].includes(value.status)
            ? 6
            : Math.min(
                6,
                Math.max(
                  0,
                  (Number(value.completedSteps) || 0) - (value.completedSteps >= 4 ? 1 : 0)
                )
              ),
        }
      : value;
  const mission = item => {
    const result = Object.fromEntries(
      Object.entries(item).filter(
        ([key]) => !['linkageDatasetIds', 'providedLinkageReferences'].includes(key)
      )
    );
    return {
      ...result,
      totalSteps: 6,
      title: result.title?.replace('지역별 생활환경 연계 분석', '지역별 생활환경 분석'),
    };
  };
  const datasets = data.datasets.filter(dataset => dataset.purpose !== 'linkage');
  const ids = new Set(datasets.map(dataset => dataset.id));
  const missions = (data.professorMissions ?? []).map(item => {
    const updated = mission(item);
    return Array.isArray(updated.datasetIds)
      ? {
          ...updated,
          datasetIds: updated.datasetIds.filter(id => ids.has(id)),
          datasetCount: updated.datasetIds.filter(id => ids.has(id)).length,
        }
      : updated;
  });
  const auxiliaryMissions = (data.auxiliary?.missions ?? []).filter(item =>
    ids.has(item.datasetId)
  );
  const missionIds = new Set([...missions, ...auxiliaryMissions].map(item => item.id));
  const results = (data.auxiliary?.results ?? []).filter(item => missionIds.has(item.missionId));
  const resultIds = new Set(results.map(item => item.id));
  return {
    ...data,
    practiceFlowVersion: 2,
    datasets,
    ...(data.professorMissions ? { professorMissions: missions } : {}),
    professorMissionAssignments: (data.professorMissionAssignments ?? []).map(item => ({
      ...item,
      ...(item.practiceProgress ? { practiceProgress: progress(item.practiceProgress) } : {}),
    })),
    studentPracticeSnapshots: Object.fromEntries(
      Object.entries(data.studentPracticeSnapshots ?? {})
        .filter(([, snapshot]) => snapshot.source !== 'practice-work-examples-v1')
        .map(([key, snapshot]) => [
          key,
          {
            ...snapshot,
            step: ['linkage', 'linkageSettings'].includes(snapshot.step)
              ? 'analysis'
              : snapshot.step,
            progress: progress(snapshot.progress),
            work: {
              ...snapshot.work,
              missionState: removeRetiredPracticeState(snapshot.work?.missionState),
            },
          },
        ])
    ),
    auxiliary: {
      ...data.auxiliary,
      missions: auxiliaryMissions,
      results,
      feedback: (data.auxiliary?.feedback ?? []).filter(item => resultIds.has(item.resultId)),
      reports: (data.auxiliary?.reports ?? []).filter(item => resultIds.has(item.resultId)),
    },
  };
}
