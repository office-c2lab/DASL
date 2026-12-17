import axiosInstance from './axiosInstance';

const datasetsPath = '/professor/datasets';
const datasetPath = id => `${datasetsPath}/${encodeURIComponent(id)}`;

function datasetFormData({ name, source, description, file }) {
  if (!(file instanceof Blob) || !file.size) throw new Error('데이터 파일을 선택해 주세요.');
  const body = new FormData();
  body.append('name', name.trim());
  body.append('source', source.trim());
  body.append('description', description?.trim() ?? '');
  body.append('file', file);
  return body;
}

export async function getDatasets({ signal } = {}) {
  const { data } = await axiosInstance.get(datasetsPath, { signal });
  return data;
}

export async function getDataset(id, { signal } = {}) {
  const { data } = await axiosInstance.get(datasetPath(id), { signal });
  return data;
}

export async function getDatasetPreview(id, { signal } = {}) {
  const { data } = await axiosInstance.get(`${datasetPath(id)}/preview`, { signal });
  return data;
}

export async function getDatasetMissions(id, { signal } = {}) {
  const { data } = await axiosInstance.get(`${datasetPath(id)}/missions`, { signal });
  return data;
}

export async function downloadDataset(id, { signal } = {}) {
  const { data } = await axiosInstance.get(`${datasetPath(id)}/download`, {
    responseType: 'blob',
    signal,
  });
  return data;
}

export async function createDataset(values) {
  const { data } = await axiosInstance.post(datasetsPath, datasetFormData(values));
  return data;
}

export async function updateDataset({ id, ...values }) {
  if (values.file === undefined) {
    // The current update API requires a file even for metadata-only edits.
    const current = await getDataset(id);
    const file = await downloadDataset(id);
    if (!current.file_name) throw new Error('기존 데이터 파일 정보를 확인할 수 없습니다.');
    values.file = new File([file], current.file_name, { type: file.type });
  }
  const { data } = await axiosInstance.patch(datasetPath(id), datasetFormData(values));
  return data;
}

export async function deleteDataset(id) {
  await axiosInstance.delete(datasetPath(id));
}

export async function toggleDatasetStatus(id) {
  const { data } = await axiosInstance.patch(`${datasetPath(id)}/status`);
  return data;
}
