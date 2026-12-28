import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../stores/useAuthStore';
import {
  getStudentMissions,
  getStudentMission,
  getStudentMissionDatasets,
  getStudentDatasetPreview,
  getStudentDatasetShape,
} from '../api/studentMissionApi';
import {
  mapStudentMissionSummary,
  mapStudentMissionDetail,
  mapStudentMissionDataset,
} from '../pages/student/missions/shared/studentApiData';
import { cacheStudentApiCatalog } from '../services/studentApiCatalog';
import { studentDatasetRowsQuery } from '../services/studentDatasetRows';

export const studentMissionQueryKeys = {
  all: ['student-missions'],
  list: studentId => ['student-missions', studentId, 'list'],
  detail: (studentId, id) => ['student-missions', studentId, 'detail', id],
  datasets: (studentId, id) => ['student-missions', studentId, 'datasets', id],
  preview: (studentId, id) => ['student-missions', studentId, 'preview', id],
  shape: (studentId, id) => ['student-missions', studentId, 'shape', id],
};

function useStudentId() {
  return useAuthStore(state =>
    state.isLoggedIn && state.role === 'student' ? state.profile.userId : null
  );
}

export const studentMissionQueries = {
  list: studentId => ({
    queryKey: studentMissionQueryKeys.list(studentId),
    queryFn: async ({ signal }) => {
      const data = (await getStudentMissions({ signal })).map(mapStudentMissionSummary);
      cacheStudentApiCatalog(studentId, { missions: data });
      return data;
    },
  }),
  detail: (studentId, id) => ({
    queryKey: studentMissionQueryKeys.detail(studentId, id),
    queryFn: async ({ signal }) => {
      const data = mapStudentMissionDetail(id, await getStudentMission(id, { signal }));
      cacheStudentApiCatalog(studentId, { missions: [data] });
      return data;
    },
  }),
  datasets: (studentId, id) => ({
    queryKey: studentMissionQueryKeys.datasets(studentId, id),
    queryFn: async ({ signal }) => {
      const data = (await getStudentMissionDatasets(id, { signal })).map(mapStudentMissionDataset);
      const catalog = cacheStudentApiCatalog(studentId, { missionId: id, datasets: data });
      return data.map(dataset => catalog.datasets[dataset.id]);
    },
  }),
  preview: (studentId, id) => ({
    queryKey: studentMissionQueryKeys.preview(studentId, id),
    queryFn: ({ signal }) => getStudentDatasetPreview(id, { signal }),
  }),
  shape: (studentId, id) => ({
    queryKey: studentMissionQueryKeys.shape(studentId, id),
    queryFn: ({ signal }) => getStudentDatasetShape(id, { signal }),
  }),
};

export function useStudentMissionListQuery({ enabled = true } = {}) {
  const studentId = useStudentId();
  return useQuery({
    ...studentMissionQueries.list(studentId),
    enabled: Boolean(studentId && enabled),
  });
}

export function useStudentMissionQuery(id, { enabled = true } = {}) {
  const studentId = useStudentId();
  return useQuery({
    ...studentMissionQueries.detail(studentId, id),
    enabled: Boolean(studentId && id && enabled),
  });
}

export function useStudentMissionDatasetsQuery(id, { enabled = true } = {}) {
  const studentId = useStudentId();
  return useQuery({
    ...studentMissionQueries.datasets(studentId, id),
    enabled: Boolean(studentId && id && enabled),
  });
}

export function useStudentDatasetPreview(id) {
  const studentId = useStudentId();
  return useQuery({
    ...studentMissionQueries.preview(studentId, id),
    enabled: Boolean(studentId && id),
  });
}

export function useStudentDatasetShape(id) {
  const studentId = useStudentId();
  return useQuery({
    ...studentMissionQueries.shape(studentId, id),
    enabled: Boolean(studentId && id),
  });
}

export function useStudentDatasetRows(id, { enabled = true } = {}) {
  const studentId = useStudentId();
  return useQuery({
    ...studentDatasetRowsQuery(studentId, id),
    enabled: Boolean(studentId && id && enabled),
  });
}
