// Illustrative examples only; these values are independent of the student's selected data.
export const missionAnalysisGuide = {
  query: {
    description:
      '선택한 데이터셋에서 조회할 컬럼을 여러 개 선택하고, 행 단위 값을 집계 없이 확인합니다.',
    question: '데이터에 어떤 항목과 값이 들어 있을까요?',
    settings: [
      ['조회 컬럼', '분석 가능한 컬럼 복수 선택'],
      ['조회 범위', '최대 1,000행'],
    ],
    usage: '개별 행의 값을 확인하거나 필터 조건에 맞는 데이터를 조회할 때 사용합니다.',
    caution:
      '개인 단위 데이터와 사용이 제한된 컬럼은 조회할 수 없으며, 표시 제한 값은 그대로 유지됩니다.',
    caption: '집계하지 않은 데이터 조회',
  },
  basic: {
    description: '데이터의 전체적인 규모와 대표적인 값을 파악하는 분석입니다.',
    question: '전체 금액의 합계와 평균은 얼마일까요?',
    settings: [
      ['분석 기준', '전체 데이터'],
      ['분석 지표', '금액'],
      ['계산 방법', '합계 (SUM)'],
    ],
    usage:
      '분석 기준과 지표를 여러 개 선택해 그룹별 합계, 평균, 개수, 최솟값·최댓값을 확인할 때 사용합니다. 기준을 선택하지 않으면 전체 데이터를 집계합니다.',
    caution:
      '평균·비율·시점별 잔액처럼 단순 합산이 적절하지 않은 값은 지표의 의미에 맞는 계산 방법을 선택해야 합니다.',
    caption: '금액 데이터의 기초 통계',
  },
  distribution: {
    description:
      '데이터 값이 어떤 범위에 집중되어 있는지, 각 값이 얼마나 자주 나타나는지 확인하는 분석입니다.',
    question: '점수는 어느 구간에 가장 많이 분포할까요?',
    settings: [
      ['분석 대상', '점수'],
      ['분석 방법', '구간별 빈도'],
    ],
    usage: '점수·금액·소요시간 등 숫자의 분포나 유형·등급 등 범주별 빈도를 파악할 때 사용합니다.',
    caution: '수치형 데이터는 구간의 크기에 따라 분포가 다르게 보일 수 있습니다.',
    caption: '점수 구간별 빈도',
  },
  trend: {
    description: '시간의 흐름에 따라 데이터가 어떻게 변화하는지 확인하는 분석입니다.',
    question: '연도별 전체 수량은 어떻게 변했을까요?',
    settings: [
      ['기간 기준', '기준연도'],
      ['분석 지표', '수량'],
      ['계산 방법', '합계 (SUM)'],
    ],
    usage:
      '같은 지표가 시간에 따라 늘거나 줄어드는 흐름을 확인할 때 사용합니다. 기간 기준에 지역·유형 등의 그룹 기준을 추가해 나눠 비교할 수 있습니다.',
    caution: '기간별 집계 단위와 데이터 수집 기준이 동일한지 확인해야 합니다.',
    caption: '연도별 수량 변화',
  },
  regional: {
    description: '지역별 분석 지표를 비교하여 지역 간 차이와 격차를 파악하는 분석입니다.',
    question: '지역별 평균 측정값은 얼마나 차이가 날까요?',
    settings: [
      ['지역 기준', '지역'],
      ['분석 지표', '측정값'],
      ['계산 방법', '평균 (AVG)'],
    ],
    usage:
      '지역에 따라 규모·평균 수준·발생 빈도가 어떻게 다른지 비교합니다. 연도·유형 등의 그룹 기준을 추가하면 같은 그룹 안에서 지역 간 격차를 계산합니다.',
    caution:
      '지역마다 표본 수·대상 규모·면적이 다를 수 있으므로 합계뿐 아니라 평균이나 비율도 함께 고려해야 합니다.',
    caption: '지역별 평균 측정값 비교',
  },
  outlier: {
    description: '일반적인 데이터 범위에서 크게 벗어나는 값을 찾아내는 분석입니다.',
    question: '다른 관측값에 비해 유난히 크거나 작은 측정값이 있을까요?',
    settings: [
      ['분석 대상', '측정값'],
      ['탐색 방법', '사분위수 범위 (IQR)'],
      ['기준 배수', '1.5'],
    ],
    usage: '금액·시간·측정값 등에서 드문 값이나 입력 오류 가능성이 있는 값을 확인할 때 사용합니다.',
    caution:
      '이상값 후보가 반드시 잘못된 데이터라는 의미는 아닙니다. Z-score와 사용자 지정 범위도 탐색 방법으로 선택할 수 있습니다.',
    caption: '사분위수 범위를 활용한 이상값 탐색',
  },
};
export const analysisGuideDistribution = [
  { range: '0~20', count: 8 },
  { range: '20~40', count: 22 },
  { range: '40~60', count: 38 },
  { range: '60~80', count: 24 },
  { range: '80~100', count: 8 },
];
export const analysisGuideTrend = [
  { year: '2021', quantity: 48000 },
  { year: '2022', quantity: 51000 },
  { year: '2023', quantity: 50000 },
  { year: '2024', quantity: 58000 },
  { year: '2025', quantity: 64000 },
];
export const analysisGuideRegions = [
  { region: '지역 A', value: 21 },
  { region: '지역 B', value: 19 },
  { region: '지역 C', value: 18 },
  { region: '지역 D', value: 30 },
];
