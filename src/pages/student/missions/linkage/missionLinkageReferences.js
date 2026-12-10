// Synthetic, prepared reference tables for linkage practice. These are separate
// from registered practice datasets and never create student review completions.
const regions = ['신북읍', '동면', '동내면', '신동면', '남산면', '후평동', '석사동', '퇴계동'];
const specifications = {
  'chuncheon-population': ['지역 생활기반 지표', ['사업체수', '생활편의시설수']],
  'regional-living-linkage': ['지역 생활환경 지표', ['생활편의시설수', '대중교통접근성지수']],
  'public-facilities': ['지역 생활수요 지표', ['생활인구', '생활편의시설수']],
  'traffic-safety': ['지역 도로환경 지표', ['도로연장', '안전시설수']],
  'welfare-demand': ['지역 복지기반 지표', ['복지시설수', '복지서비스정원']],
  'regional-consumption': ['지역 상권환경 지표', ['사업체수', '상권면적']],
  'living-environment': ['지역 환경기반 지표', ['수거시설수', '녹지면적']],
};

const references = Object.fromEntries(
  Object.entries(specifications).map(([missionId, [name, metrics]]) => {
    const id = `linkage-reference:${missionId}`;
    const columns = ['지역', '기준연도', ...metrics];
    const rows = regions.flatMap((region, index) =>
      Array.from({ length: 5 }, (_, year) => [
        region,
        2022 + year,
        100 + index * 25 + year * 8,
        20 + index * 5 + year * 2,
      ])
    );
    const version = {
      id: `${id}:v1`,
      number: 1,
      version: '1.0',
      fileAssetId: `${id}:v1:table`,
      fileName: `${missionId}-linkage-sample.json`,
      fileFormat: 'JSON',
      storage: 'provided-linkage-table',
      columns,
      rowCount: rows.length,
      columnCount: columns.length,
      tableData: rows,
      columnTypes: Object.fromEntries(
        columns.map((column, index) => [column, index ? 'integer' : 'text'])
      ),
    };
    return [
      missionId,
      {
        id,
        missionId,
        name: `${name} (연계용 데이터셋)`,
        origin: 'linkage-reference',
        active: true,
        dataUnit: 'aggregate',
        category: '기타',
        type: '합성',
        source: '실습용 합성 데이터',
        fileFormat: 'JSON',
        version: '1.0',
        description:
          '지역·기준연도별로 정리된 연계 실습용 합성 데이터입니다. 실제 통계가 아니며, 별도 전처리 없이 연계 단계에서 사용합니다.',
        rowCount: rows.length,
        columnCount: columns.length,
        currentVersionId: version.id,
        versions: [version],
        classifications: Object.fromEntries(columns.map(column => [column, 'general'])),
      },
    ];
  })
);

export function getMissionLinkageReferences(missionId) {
  return references[missionId] ? [references[missionId]] : [];
}

export function getProvidedLinkageReference(dataset, missionId = dataset?.missionId) {
  const reference = references[missionId];
  if (
    !reference ||
    dataset?.origin !== 'linkage-reference' ||
    dataset.id !== reference.id ||
    !dataset.active
  )
    return null;
  const version = dataset.versions?.find(item => item.id === dataset.currentVersionId);
  const expected = reference.versions[0];
  return dataset.currentVersionId === expected.id &&
    version?.fileAssetId === expected.fileAssetId &&
    version.storage === expected.storage &&
    JSON.stringify(version.columns) === JSON.stringify(expected.columns) &&
    JSON.stringify(version.tableData) === JSON.stringify(expected.tableData) &&
    version.rowCount === expected.rowCount
    ? reference
    : null;
}

export function getMissionLinkageDatasets(datasets, missionId) {
  return [
    ...datasets.filter(dataset => dataset.origin !== 'linkage-reference'),
    ...getMissionLinkageReferences(missionId),
  ];
}
