import { getMockDatasetMissions } from './datasetMockMissions';
import { institutionKey } from './datasetInstitutions';

export const datasetCategories = ['인구', '교통', '보건', '환경', '경제', '기타'];
export const datasetTypes = ['공공', '합성', '반출 승인 집계 데이터'];

export const exampleDatasetOwners = {
  population: { ownerRole: 'admin', ownerAccount: 'admin01', scope: 'public' },
  traffic: { ownerRole: 'admin', ownerAccount: 'admin01', scope: 'public' },
  patients: { ownerRole: 'professor', ownerAccount: 'professor01', scope: 'professor' },
  waste: { ownerRole: 'professor', ownerAccount: 'professor02', scope: 'professor' },
  consumption: { ownerRole: 'professor', ownerAccount: 'professor03', scope: 'professor' },
};

// Initial records supplied in the dataset management reference.
export const initialDatasets = [
  {
    id: 'population',
    name: '춘천시 인구 현황',
    category: '인구',
    type: '공공',
    registeredBy: '관리자',
    active: true,
    createdAt: '2026-12-02',
  },
  {
    id: 'traffic',
    name: '지역별 교통량',
    category: '교통',
    type: '공공',
    registeredBy: '관리자',
    active: true,
    createdAt: '2026-12-02',
  },
  {
    id: 'patients',
    name: '가상 환자 통계',
    category: '보건',
    type: '합성',
    registeredBy: '김교수',
    active: true,
    createdAt: '2026-12-02',
  },
  {
    id: 'waste',
    name: '생활폐기물 현황',
    category: '환경',
    type: '공공',
    registeredBy: '이교수',
    active: false,
    createdAt: '2026-12-01',
  },
  {
    id: 'consumption',
    name: '지역별 소비 현황',
    category: '경제',
    type: '반출 승인 집계 데이터',
    registeredBy: '박교수',
    active: true,
    createdAt: '2026-12-01',
  },
].map(dataset => ({
  ...dataset,
  source: '',
  fileFormat: '',
  ...exampleDatasetOwners[dataset.id],
  missions: getMockDatasetMissions(dataset.id),
  versions: [],
  currentVersionId: null,
}));

export function filterDatasets(
  datasets,
  { category = '', source = '', type = '', status = '', query = '' }
) {
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return datasets.filter(
    dataset =>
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
