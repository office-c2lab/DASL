// Mission-assigned preview fixtures, independent of administrator dataset permissions.
function makeDataset(
  id,
  name,
  category,
  description,
  rowCount,
  columns,
  preview,
  fileFormat = 'CSV'
) {
  const versionId = `${id}-v1`;
  return {
    id,
    name,
    category,
    description,
    rowCount,
    columnCount: columns.length,
    fileFormat,
    version: '1.0',
    currentVersionId: versionId,
    versions: [{ id: versionId, version: '1.0', number: 1, rowCount, columns, preview }],
  };
}

const datasets = {
  facilities: makeDataset(
    'facilities',
    '춘천시 공공시설 현황',
    '도시·시설',
    '춘천시 공공시설의 시설명, 시설 유형, 소재지 및 운영 현황 데이터',
    1248,
    [
      '시설명',
      '시설 유형',
      '행정구역',
      '소재지',
      '운영 상태',
      '운영 기관',
      '개관 연도',
      '연면적',
      '이용 정원',
      '주차 가능',
      '이용 요금',
      '기준 연도',
    ],
    [
      [
        '중앙도서관',
        '도서관',
        '석사동',
        '춘천시 석사동',
        '운영 중',
        '춘천시',
        '2017',
        '4500',
        '300',
        '가능',
        '무료',
        '2026',
      ],
      [
        '시민체육관',
        '체육시설',
        '퇴계동',
        '춘천시 퇴계동',
        '운영 중',
        '춘천시',
        '2015',
        '3200',
        '200',
        '가능',
        '유료',
        '2026',
      ],
      [
        '지역문화센터',
        '문화시설',
        '후평동',
        '춘천시 후평동',
        '운영 중',
        '춘천시',
        '2020',
        '1800',
        '100',
        '가능',
        '무료',
        '2026',
      ],
    ]
  ),
  population: makeDataset(
    'mission-population',
    '춘천시 읍면동별 인구 현황',
    '인구·사회',
    '행정구역별 인구수 및 연령대별 인구 분포 데이터',
    2400,
    [
      '행정구역',
      '기준 연도',
      '전체 인구',
      '남성 인구',
      '여성 인구',
      '유소년 인구',
      '생산연령 인구',
      '고령 인구',
    ],
    [
      ['석사동', '2026', '35000', '17000', '18000', '4200', '24500', '6300'],
      ['퇴계동', '2026', '48000', '23500', '24500', '6700', '33600', '7700'],
      ['후평동', '2026', '28000', '13600', '14400', '2800', '18200', '7000'],
    ]
  ),
  districts: makeDataset(
    'districts',
    '춘천시 행정구역 현황',
    '행정·지역',
    '행정구역명, 행정구역 코드, 면적 등 지역별 기본 정보',
    25,
    ['행정구역', '행정구역 코드', '면적', '읍면동 구분', '기준 연도', '관할 기관'],
    [
      ['석사동', '51110123', '4.3', '동', '2026', '춘천시청'],
      ['퇴계동', '51110124', '5.1', '동', '2026', '춘천시청'],
      ['후평동', '51110120', '3.7', '동', '2026', '춘천시청'],
    ],
    'XLSX'
  ),
  households: makeDataset(
    'households',
    '춘천시 지역별 가구 현황',
    '인구·사회',
    '지역별 가구 수와 가구원 수 현황 데이터',
    250,
    ['행정구역', '기준 연도', '전체 가구', '1인 가구'],
    [
      ['석사동', '2026', '15000', '5200'],
      ['퇴계동', '2026', '21000', '7100'],
    ]
  ),
  accidents: makeDataset(
    'accidents',
    '춘천시 교통사고 현황',
    '교통·안전',
    '지역별 교통사고 발생 건수와 사고 유형 데이터',
    860,
    ['행정구역', '기준 연도', '사고 유형', '발생 건수'],
    [
      ['석사동', '2026', '차대차', '42'],
      ['퇴계동', '2026', '차대사람', '18'],
    ]
  ),
  traffic: makeDataset(
    'mission-traffic',
    '춘천시 교통량 현황',
    '교통·안전',
    '지역별 도로 교통량 및 시간대별 통행 현황 데이터',
    1800,
    ['행정구역', '도로명', '시간대', '교통량'],
    [
      ['석사동', '공공도로 A', '08:00', '1240'],
      ['퇴계동', '공공도로 B', '09:00', '980'],
    ]
  ),
  safety: makeDataset(
    'safety',
    '춘천시 교통안전시설 현황',
    '교통·안전',
    '지역별 횡단보도와 교통안전시설 설치 현황 데이터',
    420,
    ['행정구역', '시설 유형', '설치 개수'],
    [
      ['석사동', '횡단보도', '32'],
      ['퇴계동', '신호등', '28'],
    ]
  ),
  welfare: makeDataset(
    'welfare',
    '춘천시 복지시설 현황',
    '복지·사회',
    '지역별 복지시설 유형과 이용 정원 데이터',
    180,
    ['행정구역', '시설 유형', '이용 정원'],
    [
      ['석사동', '노인복지관', '120'],
      ['후평동', '종합복지관', '180'],
    ]
  ),
  consumption: makeDataset(
    'mission-consumption',
    '춘천시 지역별 소비 현황',
    '경제·생활',
    '지역별 업종과 소비 규모를 집계한 데이터',
    720,
    ['행정구역', '업종', '소비 건수'],
    [
      ['석사동', '음식점', '3200'],
      ['퇴계동', '소매업', '4100'],
    ]
  ),
  waste: makeDataset(
    'mission-waste',
    '춘천시 생활폐기물 현황',
    '환경·생활',
    '지역별 생활폐기물 발생량과 처리 현황 데이터',
    300,
    ['행정구역', '기준 연도', '발생량'],
    [
      ['석사동', '2026', '1200'],
      ['퇴계동', '2026', '1500'],
    ]
  ),
};

const missionDatasetKeys = {
  'public-facilities': ['facilities', 'population', 'districts'],
  'chuncheon-population': ['population', 'districts', 'households', 'facilities'],
  'traffic-safety': ['accidents', 'traffic', 'safety', 'districts', 'population'],
  'welfare-demand': ['population', 'welfare', 'districts'],
  'regional-consumption': ['consumption', 'population', 'districts'],
  'living-environment': ['waste', 'districts'],
};

export function getMissionDatasets(missionId) {
  return (missionDatasetKeys[missionId] ?? []).map(key => datasets[key]);
}
