import { createPreprocessingTable } from '../preprocessing/missionPreprocessing.js';
import { calculateLinkageExample } from './missionLinkageEngine.js';

export const linkageFunctionGuides = [
  {
    fn: 'sum',
    label: '합계',
    column: '값',
    values: [100, 200, 300],
    expression: '100 + 200 + 300',
    description: '유효한 수치형 데이터의 값을 모두 더합니다.',
    types: '수치형 (정수·실수)',
    usage: '여러 값의 총합이 필요할 때',
    note: '숫자로 저장되어 있어도 더하는 의미가 있는 값인지 확인하세요.',
  },
  {
    fn: 'avg',
    label: '평균',
    column: '값',
    values: [20, 40, 60],
    expression: '(20 + 40 + 60) ÷ 3',
    description: '유효한 수치의 합계를 값의 개수로 나누어 산술평균을 구합니다.',
    types: '수치형 (정수·실수)',
    usage: '여러 값의 평균적인 크기를 확인할 때',
    note: '각 값의 가중치는 동일합니다. 빈 값은 평균 계산에서 제외합니다.',
  },
  {
    fn: 'count',
    label: '개수',
    column: '값',
    values: ['A', 'A', null],
    expression: '빈 값 제외 · 유효한 값 2개',
    description: '대상 컬럼에서 빈 값을 제외한 값의 개수를 셉니다.',
    types: '모든 데이터 유형',
    usage: '빈 값을 제외한 입력값 수를 확인할 때',
    note: '같은 값이 반복되어도 각각 셉니다. 대상 컬럼을 ‘전체 행’으로 선택하면 빈 값과 관계없이 모든 행을 셉니다.',
  },
  {
    fn: 'countDistinct',
    label: '고유값 개수',
    column: '값',
    values: ['A', 'A', 'B'],
    expression: '중복 제외 · A, B',
    description: '빈 값과 중복을 제외하고 서로 다른 값의 개수를 셉니다.',
    types: '모든 데이터 유형',
    usage: '서로 다른 값의 종류 수를 확인할 때',
    note: '반복되는 값은 한 번만 세고 빈 값은 제외합니다. ‘전체 행’에는 사용할 수 없습니다.',
  },
  {
    fn: 'min',
    label: '최솟값',
    column: '값',
    values: [100, 200, 300],
    expression: 'MIN(100, 200, 300)',
    description: '유효한 수치 중 가장 작은 값을 구합니다.',
    types: '수치형 (정수·실수)',
    usage: '값의 범위에서 가장 작은 값을 확인할 때',
    note: '빈 값은 제외하며, 0과 음수도 비교에 포함합니다.',
  },
  {
    fn: 'max',
    label: '최댓값',
    column: '값',
    values: [100, 200, 300],
    expression: 'MAX(100, 200, 300)',
    description: '유효한 수치 중 가장 큰 값을 구합니다.',
    types: '수치형 (정수·실수)',
    usage: '값의 범위에서 가장 큰 값을 확인할 때',
    note: '빈 값은 제외하며, 0과 음수도 비교에 포함합니다.',
  },
];

export function calculateLinkageGuideExample(guide) {
  const sample = {
    ...createPreprocessingTable(
      ['그룹', guide.column],
      guide.values.map(value => ['A', value])
    ),
    id: 'example',
    name: '계산 예시',
  };
  const reference = {
    ...createPreprocessingTable(['그룹'], [['A']]),
    id: 'reference',
    name: '비교 기준',
  };
  const config = {
    datasetIds: ['example', 'reference'],
    baseDatasetId: 'example',
    joinType: 'inner',
    keys: [{ id: 'group', baseColumn: '그룹', targets: { reference: '그룹' } }],
    aggregations: {
      example: [{ id: 'metric', column: guide.column, fn: guide.fn, alias: '집계 결과' }],
      reference: [{ id: 'rows', column: '__rows__', fn: 'count', alias: '기준 행 수' }],
    },
  };
  return calculateLinkageExample([sample, reference], config).rows[0][1];
}
