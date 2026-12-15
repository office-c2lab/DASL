export const professorMissionListPath = '/professor/missions';
export const getProfessorMissionPath = missionId =>
  `${professorMissionListPath}/${encodeURIComponent(missionId)}`;
export const getProfessorMissionAssignmentPath = missionId =>
  `${getProfessorMissionPath(missionId)}?tab=assignments`;
export const getProfessorMissionProgressPath = missionId =>
  `${getProfessorMissionPath(missionId)}?tab=progress`;

export function getMissionListNavigationState(state) {
  const restored = state?.missionListState ?? state?.assignmentListState;
  if (!restored) return {};
  return {
    missionListState: {
      ...restored,
      scope: ['all', 'public', 'private'].includes(restored.scope)
        ? restored.scope
        : restored.scope === 'draft'
          ? 'private'
          : 'all',
    },
  };
}
