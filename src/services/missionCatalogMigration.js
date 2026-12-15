// Retired mission drafts stay available as private missions with their content intact.
export function removeMissionDraftVisibility(data) {
  if (!data.professorMissions?.some(mission => mission.visibility === 'draft')) return data;
  return {
    ...data,
    professorMissions: data.professorMissions.map(mission =>
      mission.visibility === 'draft' ? { ...mission, visibility: 'private' } : mission
    ),
  };
}
