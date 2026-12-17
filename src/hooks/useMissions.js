import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMission,
  deleteMission,
  getActiveMissionDatasets,
  getMission,
  getMissions,
  toggleMissionStatus,
  updateMission,
} from '../api/missionApi';
import { datasetQueryKeys } from './useDatasets';

export const missionQueryKeys = {
  all: ['missions'],
  list: ['missions', 'list'],
  detail: id => ['missions', 'detail', id],
};

export function useMissions() {
  return useQuery({
    queryKey: missionQueryKeys.list,
    queryFn: ({ signal }) => getMissions({ signal }),
    select: missions =>
      missions.map(mission => ({
        id: mission.id,
        title: mission.name,
        visibility: mission.is_active ? 'public' : 'private',
        datasetCount: mission.dataset_count,
        createdAt: mission.created_at,
      })),
  });
}

export function useMission(id) {
  return useQuery({
    queryKey: missionQueryKeys.detail(id),
    queryFn: ({ signal }) => getMission(id, { signal }),
    enabled: Boolean(id),
    select: mission => ({
      mission: {
        id: mission.id,
        title: mission.name,
        visibility: mission.is_active ? 'public' : 'private',
        datasetIds: mission.datasets.map(dataset => dataset.id),
      },
      overview: {
        background: mission.description,
        goals: (mission.goals ?? []).map(goal => goal.name),
        instructions: (mission.goals ?? []).map(goal => ({
          title: goal.name,
          description: goal.description,
        })),
      },
      datasets: mission.datasets.map(dataset => ({
        id: dataset.id,
        dataset: { ...dataset, active: false },
      })),
    }),
  });
}

export function useActiveMissionDatasets() {
  return useQuery({
    queryKey: datasetQueryKeys.activeForMissions,
    queryFn: ({ signal }) => getActiveMissionDatasets({ signal }),
    select: datasets => datasets.map(dataset => ({ ...dataset, active: true })),
  });
}

function useMissionMutation(mutationFn, { deleting = false } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: missionQueryKeys.all,
    mutationFn,
    onSuccess: async (_, variables) => {
      if (deleting) {
        await client.cancelQueries({ queryKey: missionQueryKeys.all });
        client.removeQueries({ queryKey: missionQueryKeys.detail(variables), exact: true });
        client.setQueryData(missionQueryKeys.list, missions =>
          missions?.filter(mission => mission.id !== variables)
        );
        await client.invalidateQueries({ queryKey: missionQueryKeys.list });
      } else {
        await client.invalidateQueries({ queryKey: missionQueryKeys.all });
      }
      await client.invalidateQueries({ queryKey: datasetQueryKeys.missionUsage });
    },
  });
}

export function useCreateMission() {
  return useMissionMutation(createMission);
}
export function useUpdateMission() {
  return useMissionMutation(updateMission);
}
export function useDeleteMission() {
  return useMissionMutation(deleteMission, { deleting: true });
}
export function useToggleMissionStatus() {
  return useMissionMutation(toggleMissionStatus);
}
export function useMissionMutationPending() {
  return useIsMutating({ mutationKey: missionQueryKeys.all }) > 0;
}
