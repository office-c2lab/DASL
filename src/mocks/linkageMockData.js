import { profileTable } from '../pages/admin/datasets/datasetFile.js';

export const linkageCatalogSeed = 'linkage-datasets-v1';

const specifications = [
  [
    'linkage-demographics',
    '지역별 인구·가구 집계',
    '인구',
    'admin01',
    ['총인구', '세대수', '고령인구'],
  ],
  ['linkage-facilities', '지역별 공공시설 집계', '기타', 'admin01', ['공공시설수', '시설이용인원']],
  [
    'linkage-transport',
    '지역별 대중교통 이용 집계',
    '교통',
    'admin01',
    ['대중교통이용건수', '정류장수'],
  ],
  ['linkage-economy', '지역별 경제활동 집계', '경제', 'admin01', ['사업체수', '소비건수']],
  [
    'linkage-welfare',
    '지역별 복지시설·이용정원',
    '기타',
    'professor01',
    ['복지시설수', '이용정원'],
  ],
  [
    'linkage-environment',
    '지역별 환경 관리 지표',
    '환경',
    'professor01',
    ['수거시설수', '녹지면적'],
  ],
  ['linkage-commerce', '지역별 상권 보조 지표', '경제', 'professor02', ['상점수', '유동인구']],
];

export function createLinkageMockDatasets(users, fileContents, tableToCsv, regions) {
  return specifications.map(([id, name, category, account, metrics], index) => {
    const owner = users.find(user => user.username === account);
    const versions = [1, 2, 3].map(number => {
      const table = [
        ['지역', '기준연도', ...metrics],
        ...regions.flatMap((region, regionIndex) =>
          Array.from({ length: 5 }, (_, year) => [
            region,
            2022 + year,
            ...metrics.map(
              (_, metricIndex) =>
                (regionIndex + 1) * (index + 2) * (metricIndex + 1) * 10 + year * 5 + number
            ),
          ])
        ),
      ];
      const csv = tableToCsv(table);
      const fileAssetId = `seed-${id}-v${number}`;
      const fileName = `${id}_v${number}.csv`;
      fileContents.set(fileAssetId, {
        name: fileName,
        content: csv,
        type: 'text/csv;charset=utf-8',
      });
      return {
        ...profileTable(table),
        id: `${id}-v${number}`,
        number,
        version: `${number}.0`,
        fileAssetId,
        fileName,
        fileFormat: 'CSV',
        fileSize: new TextEncoder().encode(csv).length,
        createdAt: `2026-${number === 3 ? '12-01' : number === 2 ? '11-24' : '11-15'}T00:00:00Z`,
        createdBy: account,
        note: number === 1 ? '연계용 합성 집계 자료 최초 등록' : '집계 지표 보완',
      };
    });
    const current = versions.at(-1);
    return {
      id,
      name,
      category,
      type: '합성',
      purpose: 'linkage',
      source: 'DASL',
      sourceUrl: '',
      description: `${name} 연계 실습을 위한 합성 집계 자료입니다. 지역·기준연도를 공통 키로 사용하며, 실제 통계가 아닙니다.`,
      ownerRole: owner.role,
      ownerAccount: account,
      registeredAccount: account,
      registeredBy: owner.name,
      scope: owner.role === 'admin' ? 'public' : 'professor',
      active: id !== 'linkage-economy',
      createdAt: versions[0].createdAt,
      rawDownloadPolicy: 'restricted',
      resultUsePolicy: 'inherit',
      usageRestrictions: '실습용 합성 데이터로 실제 정책 판단의 근거로 사용할 수 없습니다.',
      versions,
      currentVersionId: current.id,
      version: current.version,
      fileFormat: current.fileFormat,
      fileSize: current.fileSize,
      rowCount: current.rowCount,
      columnCount: current.columnCount,
      missions: [],
    };
  });
}

export function mergeLinkageMockCatalog(envelope, seeds) {
  if (envelope.seededCatalogs?.includes(linkageCatalogSeed)) return envelope;
  const existingIds = new Set(envelope.data.datasets.map(dataset => dataset.id));
  const additions = seeds.filter(
    dataset =>
      !existingIds.has(dataset.id) &&
      envelope.data.users.some(
        user => user.username === dataset.ownerAccount && user.role === dataset.ownerRole
      )
  );
  return {
    ...envelope,
    seededCatalogs: [...(envelope.seededCatalogs ?? []), linkageCatalogSeed],
    data: {
      ...envelope.data,
      datasets: [...envelope.data.datasets, ...structuredClone(additions)],
    },
  };
}
