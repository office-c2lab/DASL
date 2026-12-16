// 미션 관리 API 연결 전 목록 화면용 예시 데이터.
export const missionVisibility = {
  public: { label: '공개', className: 'bg-soft-blue text-primary' },
  private: { label: '비공개', className: 'bg-background text-muted' },
};

export function formatMissionCreatedDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replaceAll('-', '.');
}

export const managementMissions = [
  {
    id: 'chuncheon-population',
    title: '춘천시 인구 변화 및 지역 격차 분석',
    ownerAccount: 'professor01',
    datasetCount: 4,
    dueDate: '2026-12-18',
    visibility: 'public',
  },
  {
    id: 'regional-living-linkage',
    title: '지역별 생활환경 분석',
    ownerAccount: 'professor01',
    datasetCount: 3,
    dueDate: '2026-12-24',
    visibility: 'public',
  },
  {
    id: 'public-facilities',
    title: '공공시설 분포 및 접근성 분석',
    ownerAccount: 'professor01',
    datasetCount: 3,
    dueDate: '2026-12-24',
    visibility: 'public',
  },
  {
    id: 'traffic-safety',
    title: '지역별 교통사고 및 안전 현황 분석',
    ownerAccount: 'professor01',
    datasetCount: 5,
    dueDate: '2026-12-24',
    visibility: 'public',
  },
  {
    id: 'welfare-demand',
    title: '고령화 추이 및 복지 수요 분석',
    ownerAccount: 'professor01',
    datasetCount: 3,
    dueDate: '2026-12-01',
    visibility: 'private',
  },
  {
    id: 'regional-consumption',
    title: '지역별 소비 패턴 및 상권 특성 분석',
    ownerAccount: 'professor01',
    datasetCount: 3,
    dueDate: '2026-11-27',
    visibility: 'private',
  },
  {
    id: 'living-environment',
    title: '생활폐기물 발생 추이 및 지역별 특성 분석',
    ownerAccount: 'professor01',
    datasetCount: 2,
    dueDate: '',
    visibility: 'private',
  },
];

export function getOwnedManagementMissions(missions, { role, account }) {
  if (role !== 'professor' || !account) return [];
  return missions.filter(mission => mission.ownerAccount === account);
}

export function filterManagementMissions(missions, { scope, query }) {
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return missions.filter(
    mission =>
      (scope === 'all' || mission.visibility === scope) &&
      (!keyword ||
        [mission.title].some(value => value.toLocaleLowerCase('ko-KR').includes(keyword)))
  );
}
