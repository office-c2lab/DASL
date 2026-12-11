import { profileTable } from '../pages/admin/datasets/datasetFile';
import { getMockDatasetMissions } from '../pages/admin/datasets/datasetMockMissions';
import { defaultBackupSettings } from '../pages/admin/system/backup/backupData';
import { defaultSecurityPolicy } from '../pages/admin/system/security-policy/securityPolicyData';
import { createLinkageMockDatasets } from './linkageMockData';

export const mockCredential = {
  algorithm: 'PBKDF2',
  iterations: 100000,
  salt: 'dasl-mock-seed-v1',
  digest: 'd2d333daf28be5e7dba0386f88acb6640cf830ee5f435340966795d4980793bc',
};
const universities = ['강원대학교', '강릉원주대학교', '한림대학교', '연세대학교 미래캠퍼스'];
const professorNames = [
  '김도윤',
  '이서연',
  '박지훈',
  '최수빈',
  '정현우',
  '강민서',
  '조예진',
  '윤서준',
];
const studentNames = [
  '김민준',
  '이서윤',
  '박지우',
  '최도현',
  '정하은',
  '강서준',
  '조하린',
  '윤시우',
  '장수아',
  '임예준',
  '한지민',
  '오도윤',
  '서예린',
  '신준서',
  '권채원',
  '황지호',
  '안서현',
  '송은우',
  '류다은',
  '전현준',
  '홍소율',
  '고지안',
  '문시윤',
  '양예은',
  '손건우',
  '배나연',
  '백우진',
  '허유진',
  '남수호',
  '심지원',
  '노태윤',
  '하수빈',
  '곽민재',
  '성채윤',
  '차주원',
  '주아린',
];

export const mockUsers = [
  {
    id: 'user-admin01',
    username: 'admin01',
    name: '시스템 관리자',
    role: 'admin',
    university: '강원대학교',
    status: 'active',
    createdAt: '2026-09-01T00:00:00Z',
    credential: mockCredential,
  },
  ...professorNames.map((name, index) => ({
    id: `user-professor${String(index + 1).padStart(2, '0')}`,
    username: `professor${String(index + 1).padStart(2, '0')}`,
    name,
    role: 'professor',
    university: universities[index % universities.length],
    status: index === 6 ? 'inactive' : 'active',
    createdAt: new Date(Date.UTC(2026, 9, index + 1)).toISOString(),
    credential: mockCredential,
  })),
  ...studentNames.map((name, index) => ({
    id: `user-student${String(index + 1).padStart(2, '0')}`,
    username: `student${String(index + 1).padStart(2, '0')}`,
    name,
    role: 'student',
    university: index === 34 ? '' : universities[index % universities.length],
    academicNumber: String(20260001 + index),
    status: index % 9 === 8 ? 'inactive' : 'active',
    createdAt: new Date(Date.UTC(2026, 10, (index % 28) + 1)).toISOString(),
    credential: mockCredential,
  })),
];

const specs = [
  ['population', '춘천시 인구 현황', '인구', '공공', '춘천시', 'admin01'],
  ['traffic', '지역별 교통량', '교통', '공공', '강원특별자치도', 'admin01'],
  ['patients', '가상 환자 통계', '보건', '합성', '강원대학교', 'professor01'],
  ['waste', '생활폐기물 현황', '환경', '공공', '춘천시', 'professor02'],
  [
    'consumption',
    '지역별 소비 현황',
    '경제',
    '반출 승인 집계 데이터',
    '강원특별자치도',
    'professor03',
  ],
  ['weather', '월별 기상 관측', '환경', '공공', '기상청', 'admin01'],
  ['education', '지역별 교육 통계', '인구', '공공', '강원특별자치도교육청', 'admin01'],
  ['facilities', '공공시설 이용 현황', '기타', '공공', '춘천시', 'admin01'],
  [
    'mobility',
    '대중교통 승하차 통계',
    '교통',
    '반출 승인 집계 데이터',
    '강원대학교',
    'professor04',
  ],
  ['health', '건강 지표 분석 자료', '보건', '합성', '한림대학교', 'professor05'],
  [
    'commerce',
    '상권별 매출 집계',
    '경제',
    '반출 승인 집계 데이터',
    '강릉원주대학교',
    'professor06',
  ],
  ['tourism', '관광시설 방문 현황', '기타', '공공', '강원관광재단', 'admin01'],
];
const regions = ['신북읍', '동면', '동내면', '신동면', '남산면', '후평동', '석사동', '퇴계동'];
export const mockFileContents = new Map();
const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
export const tableToCsv = table =>
  '\uFEFF' + table.map(row => row.map(csvCell).join(',')).join('\r\n');

function makeTable(category, seed, version) {
  const columns = {
    인구: ['지역', '기준연도', '남성', '여성', '총인구', '세대수', '고령인구', '비고'],
    교통: ['지역', '기준연도', '시간대', '승용차', '화물차', '버스', '총교통량', '비고'],
    보건: ['환자번호', '연령', '성별', '진료과', '수축기혈압', '이완기혈압', '진료비', '비고'],
    환경: ['지역', '기준연도', '측정월', '측정량', '재활용률', '측정일수', '시설수', '비고'],
    경제: ['지역', '기준연도', '업종', '거래건수', '소비금액', '평균금액', '사업체수', '비고'],
    기타: ['시설명', '지역', '설치연도', '시설유형', '수용인원', '이용건수', '가동률', '비고'],
  }[category];
  const rows = Array.from({ length: 72 + seed * 9 + version * 6 }, (_, index) => {
    const base = 700 + seed * 71 + index * 19 + version * 13;
    const region = regions[index % regions.length];
    const year = 2022 + (index % 5);
    const note = index % 7 === 0 ? '확인 필요' : '';
    if (category === '인구')
      return [
        region,
        year,
        base,
        base + 40,
        base * 2 + 40,
        Math.floor(base / 2),
        index % 17 === 0 ? null : Math.floor(base / 4),
        note,
      ];
    if (category === '교통')
      return [
        region,
        year,
        `${String(index % 24).padStart(2, '0')}:00`,
        base,
        80 + (index % 50),
        20 + (index % 12),
        base + 100 + (index % 50) + (index % 12),
        note,
      ];
    if (category === '보건')
      return [
        `P${String(index + 1).padStart(5, '0')}`,
        20 + (index % 65),
        index % 2 ? '여성' : '남성',
        ['내과', '외과', '정형외과'][index % 3],
        index % 17 === 0 ? null : 110 + (index % 35),
        65 + (index % 25),
        base * 100,
        note,
      ];
    if (category === '환경')
      return [
        region,
        year,
        (index % 12) + 1,
        Number((base / 11).toFixed(1)),
        index % 17 === 0 ? null : 40 + (index % 50),
        25 + (index % 6),
        2 + (index % 9),
        note,
      ];
    if (category === '경제')
      return [
        region,
        year,
        ['음식점', '소매업', '숙박업', '서비스업'][index % 4],
        base,
        base * 17000,
        index % 17 === 0 ? null : 17000,
        10 + (index % 30),
        note,
      ];
    return [
      `지역시설 ${(index % 16) + 1}`,
      region,
      2010 + (index % 15),
      ['문화', '체육', '관광'][index % 3],
      50 + (index % 200),
      base,
      Number((60 + (index % 40) + version / 10).toFixed(1)),
      note,
    ];
  });
  for (let index = 29; index < rows.length; index += 29) rows[index] = [...rows[index - 1]];
  return [columns, ...rows];
}

const practiceMockDatasets = specs.map(([id, name, category, type, source, account], index) => {
  const owner = mockUsers.find(user => user.username === account);
  const versions = [1, 2, 3].map(number => {
    const table = makeTable(category, index, number);
    const csv = tableToCsv(table);
    const fileAssetId = `seed-${id}-v${number}`;
    mockFileContents.set(fileAssetId, {
      name: `${id}_v${number}.csv`,
      content: csv,
      type: 'text/csv;charset=utf-8',
    });
    return {
      ...profileTable(table),
      id: `${id}-v${number}`,
      number,
      version: `${number}.0`,
      fileAssetId,
      fileName: `${id}_v${number}.csv`,
      fileFormat: 'CSV',
      fileSize: new TextEncoder().encode(csv).length,
      createdAt: `2026-${number === 3 ? '12-01' : number === 2 ? '11-24' : '11-15'}T00:00:00Z`,
      createdBy: account,
      note:
        number === 1
          ? '최초 등록'
          : number === 2
            ? '누락 데이터 보완 및 항목 정비'
            : '최신 집계 데이터 반영',
    };
  });
  let missions = getMockDatasetMissions(id);
  if (!missions.length)
    missions = [
      {
        id: `${id}-analysis`,
        name: `${category} 데이터 탐색 분석`,
        professor:
          owner.role === 'professor' ? owner.name : professorNames[index % professorNames.length],
        versionNumber: '2.0',
        status: index % 2 ? 'completed' : 'active',
      },
    ];
  missions = missions.map((mission, missionIndex) => {
    const professor = mockUsers.filter(user => user.role === 'professor')[
      (index + missionIndex) % 8
    ];
    return { ...mission, professor: professor.name, professorAccount: professor.username };
  });
  const current = versions.at(-1);
  return {
    id,
    name,
    category,
    type,
    source,
    sourceUrl: '',
    description: `${source}의 ${name} 자료입니다. 지역별·연도별 비교와 데이터 품질 분석에 활용할 수 있습니다.`,
    ownerRole: owner.role,
    ownerAccount: account,
    scope: owner.role === 'admin' ? 'public' : 'professor',
    registeredBy: owner.name,
    registeredAccount: account,
    active: index % 5 !== 3,
    createdAt: versions[0].createdAt,
    versions,
    currentVersionId: current.id,
    version: current.version,
    fileFormat: current.fileFormat,
    fileSize: current.fileSize,
    rowCount: current.rowCount,
    columnCount: current.columnCount,
    missions,
  };
});

export const mockLinkageDatasets = createLinkageMockDatasets(
  mockUsers,
  mockFileContents,
  tableToCsv,
  regions
);
export const mockDatasets = [...practiceMockDatasets, ...mockLinkageDatasets];

export function createMockDomain() {
  const missions = mockDatasets.flatMap(dataset =>
    dataset.missions.map(mission => ({ ...mission, datasetId: dataset.id }))
  );
  const results = mockUsers
    .filter(user => user.role === 'student')
    .slice(0, 24)
    .map((student, index) => ({
      id: `result-${index + 1}`,
      studentId: student.id,
      missionId: missions[index % missions.length].id,
      score: 70 + (index % 29),
      submittedAt: '2026-12-01T06:00:00Z',
      report: '지역별 분포와 결측값을 확인하고 주요 지표를 비교했습니다.',
    }));
  return structuredClone({
    users: mockUsers,
    datasets: mockDatasets,
    backupSettings: defaultBackupSettings,
    auxiliary: {
      missions,
      results,
      feedback: results.slice(0, 12).map((result, index) => ({
        id: `feedback-${index + 1}`,
        resultId: result.id,
        professorAccount: missions.find(mission => mission.id === result.missionId)
          .professorAccount,
        content: '분석 기준과 시각화 결과가 적절합니다. 결측값 처리 근거를 추가해 주세요.',
      })),
      reports: results.slice(0, 6).map((result, index) => ({
        id: `report-${index + 1}`,
        resultId: result.id,
        title: '지역 데이터 분석 보고서',
        chart: 'bar',
      })),
      securityPolicy: {
        ...defaultSecurityPolicy,
        version: '1.0',
        requireExportApproval: true,
        auditRetentionDays: 90,
        restrictedColumns: ['환자번호'],
      },
    },
  });
}

export function createHistoricalDomain(generation = 2) {
  const data = createMockDomain();
  data.users = data.users.filter(
    user => user.role !== 'student' || Number(user.username.slice(-2)) <= 24 + generation * 4
  );
  data.datasets = data.datasets.slice(0, 8 + generation).map(dataset => {
    const versions = dataset.versions.slice(0, generation + 1);
    const current = versions.at(-1);
    return {
      ...dataset,
      versions,
      currentVersionId: current.id,
      version: current.version,
      rowCount: current.rowCount,
      columnCount: current.columnCount,
      fileSize: current.fileSize,
      missions: dataset.missions.map(mission => ({
        ...mission,
        versionNumber: versions.some(version => version.version === mission.versionNumber)
          ? mission.versionNumber
          : current.version,
      })),
    };
  });
  const datasetIds = new Set(data.datasets.map(dataset => dataset.id));
  data.auxiliary.missions = data.datasets
    .flatMap(dataset => dataset.missions.map(mission => ({ ...mission, datasetId: dataset.id })))
    .filter(mission => datasetIds.has(mission.datasetId));
  const missionIds = new Set(data.auxiliary.missions.map(mission => mission.id));
  data.auxiliary.results = data.auxiliary.results.filter(result =>
    missionIds.has(result.missionId)
  );
  const resultIds = new Set(data.auxiliary.results.map(result => result.id));
  data.auxiliary.feedback = data.auxiliary.feedback.filter(item => resultIds.has(item.resultId));
  data.auxiliary.reports = data.auxiliary.reports.filter(item => resultIds.has(item.resultId));
  return data;
}
