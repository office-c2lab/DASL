export const datasetMockMissions = {
  population: [
    {
      id: 'population-change',
      name: '지역 인구 변화 분석',
      professor: '김교수',
      versionNumber: '1.0',
      status: 'active',
    },
    {
      id: 'population-quality',
      name: '공공데이터 품질 분석',
      professor: '이교수',
      versionNumber: '1.0',
      status: 'active',
    },
    {
      id: 'population-comparison',
      name: '지역별 인구 비교',
      professor: '박교수',
      versionNumber: '1.0',
      status: 'completed',
    },
  ],
  traffic: [
    {
      id: 'traffic-pattern',
      name: '시간대별 교통량 분석',
      professor: '김교수',
      versionNumber: '1.0',
      status: 'active',
    },
    {
      id: 'traffic-comparison',
      name: '지역별 교통 혼잡도 비교',
      professor: '이교수',
      versionNumber: '1.0',
      status: 'completed',
    },
  ],
  patients: [
    {
      id: 'patient-statistics',
      name: '합성 환자 데이터 기초통계',
      professor: '김교수',
      versionNumber: '1.0',
      status: 'active',
    },
    {
      id: 'patient-privacy',
      name: '보건 데이터 비식별 처리 실습',
      professor: '박교수',
      versionNumber: '1.0',
      status: 'active',
    },
  ],
  waste: [
    {
      id: 'waste-trend',
      name: '생활폐기물 발생 추이 분석',
      professor: '이교수',
      versionNumber: '1.0',
      status: 'completed',
    },
  ],
  consumption: [
    {
      id: 'consumption-pattern',
      name: '지역별 소비 패턴 분석',
      professor: '박교수',
      versionNumber: '1.0',
      status: 'active',
    },
    {
      id: 'consumption-aggregate',
      name: '집계 데이터 반출 검토 실습',
      professor: '김교수',
      versionNumber: '1.0',
      status: 'completed',
    },
  ],
};

export function getMockDatasetMissions(id) {
  return (datasetMockMissions[id] ?? []).map(mission => ({ ...mission }));
}
