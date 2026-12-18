import axiosInstance from './axiosInstance';

const missionPath = id => `/student/missions/${encodeURIComponent(id)}`;

export async function getStudentMissions({ signal } = {}) {
  const { data } = await axiosInstance.get('/student/missions', { signal });
  return data;
}

export async function getStudentMission(id, { signal } = {}) {
  const { data } = await axiosInstance.get(missionPath(id), { signal });
  return data;
}

export async function getStudentMissionDatasets(id, { signal } = {}) {
  const { data } = await axiosInstance.get(`${missionPath(id)}/datasets`, { signal });
  return data;
}

export async function getStudentDatasetPreview(id, { signal } = {}) {
  const { data } = await axiosInstance.get(`/student/datasets/${encodeURIComponent(id)}/preview`, {
    signal,
  });
  return data;
}
