export const missionDeliverables = Object.freeze(
  [
    {
      title: '데이터 품질 및 보안성 판단 결과',
      description: '데이터 품질 판단·원본 데이터의 민감도 및 활용 범위',
    },
    { title: '분석 조건 및 수행 내역', description: '전처리 작업과 분석 조건·수행 내역' },
    { title: '분석 대시보드', description: '선택한 시각화 결과를 공통 디자인에 배치한 대시보드' },
    {
      title: '최종 분석 보고서',
      description: '분석 결과 해석·주요 시사점·분석 결과의 공유 및 반출 가능 여부',
    },
  ].map(item => Object.freeze(item))
);
