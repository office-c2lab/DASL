import axiosInstance from './axiosInstance';

const missionsPath = '/professor/missions';
const missionPath = id => `${missionsPath}/${encodeURIComponent(id)}`;

export async function getMissions({ signal } = {}) {
  const { data } = await axiosInstance.get(missionsPath, { signal });
  return data;
}

export async function getMission(id, { signal } = {}) {
  const { data } = await axiosInstance.get(missionPath(id), { signal });
  return data;
}

export async function getActiveMissionDatasets({ signal } = {}) {
  const { data } = await axiosInstance.get(`${missionsPath}/datasets`, { signal });
  return data;
}

export async function createMission(values) {
  const { data } = await axiosInstance.post(missionsPath, values);
  return data;
}

export async function updateMission({ id, values }) {
  const { data } = await axiosInstance.patch(missionPath(id), values);
  return data;
}

export async function deleteMission(id) {
  await axiosInstance.delete(missionPath(id));
}

export async function toggleMissionStatus(id) {
  const { data } = await axiosInstance.patch(`${missionPath(id)}/status`);
  return data;
}
