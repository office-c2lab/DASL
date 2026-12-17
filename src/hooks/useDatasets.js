import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createDataset,
  deleteDataset,
  downloadDataset,
  getDataset,
  getDatasetMissions,
  getDatasetPreview,
  getDatasets,
  toggleDatasetStatus,
  updateDataset,
} from '../api/datasetApi';

export const datasetQueryKeys = {
  all: ['datasets'],
  list: ['datasets', 'list'],
  activeForMissions: ['datasets', 'active-for-missions'],
  detail: id => ['datasets', 'detail', id],
  preview: id => ['datasets', 'detail', id, 'preview'],
  missionUsage: ['datasets', 'mission-usage'],
  missions: id => ['datasets', 'mission-usage', id],
};

export function useDatasets() {
  return useQuery({
    queryKey: datasetQueryKeys.list,
    queryFn: ({ signal }) => getDatasets({ signal }),
    select: datasets =>
      datasets.map(dataset => ({
        id: dataset.id,
        name: dataset.name,
        registeredBy: dataset.creator_name || '미등록',
        active: dataset.is_active,
        createdAt: dataset.created_at,
      })),
  });
}

export function useDataset(id) {
  return useQuery({
    queryKey: datasetQueryKeys.detail(id),
    queryFn: ({ signal }) => getDataset(id, { signal }),
    enabled: Boolean(id),
    select: dataset => ({ ...dataset, id }),
  });
}

export function useDownloadDataset() {
  return useMutation({ mutationFn: id => downloadDataset(id) });
}

export function useDatasetPreview(id) {
  return useQuery({
    queryKey: datasetQueryKeys.preview(id),
    queryFn: ({ signal }) => getDatasetPreview(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useDatasetMissions(id) {
  return useQuery({
    queryKey: datasetQueryKeys.missions(id),
    queryFn: ({ signal }) => getDatasetMissions(id, { signal }),
    enabled: Boolean(id),
  });
}

function useDatasetMutation(mutationFn, { deleting = false } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: datasetQueryKeys.all,
    mutationFn,
    onSuccess: async (_, variables) => {
      if (deleting) {
        // Unmounting the detail page after deletion must not refetch the removed item.
        await client.cancelQueries({ queryKey: datasetQueryKeys.all });
        client.removeQueries({ queryKey: datasetQueryKeys.detail(variables), exact: true });
        client.removeQueries({ queryKey: datasetQueryKeys.preview(variables), exact: true });
        client.removeQueries({ queryKey: datasetQueryKeys.missions(variables), exact: true });
        client.setQueryData(datasetQueryKeys.list, datasets =>
          datasets?.filter(dataset => dataset.id !== variables)
        );
        await client.invalidateQueries({ queryKey: datasetQueryKeys.list });
        await client.invalidateQueries({ queryKey: datasetQueryKeys.activeForMissions });
      } else {
        await client.invalidateQueries({ queryKey: datasetQueryKeys.all });
      }
    },
  });
}

export function useCreateDataset() {
  return useDatasetMutation(createDataset);
}

export function useUpdateDataset() {
  return useDatasetMutation(updateDataset);
}

export function useDeleteDataset() {
  return useDatasetMutation(deleteDataset, { deleting: true });
}

export function useToggleDatasetStatus() {
  return useDatasetMutation(toggleDatasetStatus);
}

export function useDatasetMutationPending() {
  return useIsMutating({ mutationKey: datasetQueryKeys.all }) > 0;
}
