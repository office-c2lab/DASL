import { mockDatasets } from '../../../mocks/mockData';
import { institutionKey } from './datasetInstitutions';
import { normalizeDatasetSecurity } from './datasetSecurity';
import { getDatasetPurpose } from './datasetPurpose';

export const datasetCategories = ['인구', '교통', '보건', '환경', '경제', '기타'];
export const datasetTypes = ['공공', '합성', '반출 승인 집계 데이터'];

export const exampleDatasetOwners = {
  population: { ownerRole: 'admin', ownerAccount: 'admin01', scope: 'public' },
  traffic: { ownerRole: 'admin', ownerAccount: 'admin01', scope: 'public' },
  patients: { ownerRole: 'professor', ownerAccount: 'professor01', scope: 'professor' },
  waste: { ownerRole: 'professor', ownerAccount: 'professor02', scope: 'professor' },
  consumption: { ownerRole: 'professor', ownerAccount: 'professor03', scope: 'professor' },
};

export const initialDatasets = mockDatasets;

export function filterDatasets(
  datasets,
  { category = '', source = '', type = '', status = '', purpose = '', query = '' }
) {
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return datasets.filter(
    dataset =>
      (!purpose || getDatasetPurpose(dataset) === purpose) &&
      (!category || dataset.category === category) &&
      (!source || institutionKey(dataset.source) === institutionKey(source)) &&
      (!type || dataset.type === type) &&
      (!status || dataset.active === (status === 'active')) &&
      (!keyword ||
        institutionKey(dataset.source).includes(institutionKey(keyword)) ||
        [dataset.name, dataset.source, dataset.registeredBy].some(value =>
          String(value ?? '')
            .toLocaleLowerCase('ko-KR')
            .includes(keyword)
        ))
  );
}

export function formatDatasetDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '미등록';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replaceAll('-', '.');
}

export function normalizeDataset(dataset) {
  const current = dataset.versions?.find(version => version.id === dataset.currentVersionId);
  return {
    ...dataset,
    ...normalizeDatasetSecurity(dataset),
    purpose: getDatasetPurpose(dataset),
    type: dataset.type === '승인 집계' ? '반출 승인 집계 데이터' : dataset.type,
    sourceUrl: dataset.sourceUrl ?? '',
    description: dataset.description ?? '',
    fileSize: dataset.fileSize ?? current?.fileSize ?? null,
    rowCount: dataset.rowCount ?? current?.rowCount ?? null,
    columnCount: dataset.columnCount ?? current?.columnCount ?? null,
    version: dataset.version ?? (current ? (current.version ?? `${current.number}.0`) : null),
    fileFormat: dataset.fileFormat ?? '',
    scope: dataset.scope ?? (dataset.ownerRole === 'professor' ? 'professor' : 'public'),
    ownerRole: dataset.ownerRole ?? (dataset.scope === 'professor' ? 'professor' : 'admin'),
    ownerAccount: dataset.ownerAccount ?? dataset.registeredAccount ?? '',
    missions: dataset.missions ?? [],
    versions: dataset.versions ?? [],
    currentVersionId: dataset.currentVersionId ?? null,
  };
}

export function makeVersion(fileData, versions, actor, note = '') {
  const number = Math.max(0, ...versions.map(version => version.number)) + 1;
  return {
    ...fileData,
    id: crypto.randomUUID(),
    number,
    version: `${number}.0`,
    createdAt: new Date().toISOString(),
    createdBy: actor,
    note: note.trim(),
  };
}

export function formatVersion(version) {
  const value = String(version.version ?? version.number);
  return `v${value.includes('.') ? value : `${value}.0`}`;
}

export function formatFileSize(bytes) {
  if (bytes === undefined || bytes === null) return '미등록';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getDatasetScope(role) {
  if (role === 'admin') return 'public';
  if (role === 'professor') return 'professor';
  throw new Error('데이터셋 등록 권한이 없습니다.');
}
