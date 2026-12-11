export const missionDeliverables = Object.freeze(
  [
    { title: '데이터 품질 및 보안성 판단 결과', description: '품질 점검 및 민감도 분류' },
    { title: '분석 조건 및 수행 내역', description: '전처리·연계·분석 이력' },
    { title: '사용자 정의 대시보드', description: '차트 및 데이터 시각화' },
    { title: '최종 분석 보고서', description: '분석 결과와 주요 시사점' },
  ].map(item => Object.freeze(item))
);
