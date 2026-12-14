export const MINIMUM_ANALYSIS_GROUP_SIZE = 5;
export const SUPPRESSED_ANALYSIS_CELL = '표시 제한';

export function getAnalysisColumnRestriction(input, column) {
  const classification = input.classifications?.[column];
  if (classification === 'identifier' || input.roles?.[column] === 'identifier')
    return '개인 식별 컬럼 사용 불가';
  if (input.roles?.[column] === 'exclude') return '분석 제외 컬럼';
  if (classification === 'sensitive') return '민감정보 컬럼 사용 불가';
  if (
    /주민.*번호|외국인.*번호|여권.*번호|운전면허|성명|이름|전화|휴대폰|이메일|전자우편|(?:^|[ _])(?:name|email|phone|ssn|person[_ ]?id|user[_ ]?id)(?:$|[ _])/i.test(
      column
    )
  )
    return '개인 식별 컬럼 사용 불가';
  return '';
}

export function isPersonalAnalysisInput(input) {
  return (
    input.dataUnit === 'individual' ||
    Object.values(input.classifications ?? {}).some(value =>
      ['identifier', 'quasiIdentifier', 'sensitive'].includes(value)
    ) ||
    Object.values(input.roles ?? {}).includes('identifier') ||
    input.columns.some(column => getAnalysisColumnRestriction(input, column).startsWith('개인'))
  );
}

// Disclosure control is applied before a result can be rendered or persisted.
// Never attach unmasked group values to the returned result or its metadata.
export function protectAnalysisGroup(group, metrics) {
  const smallGroup = group.rowCount < MINIMUM_ANALYSIS_GROUP_SIZE;
  const smallMetric = metrics.some((metric, index) => {
    const contributors = group.metricValues[index].filter(
      value => value !== null && value !== undefined && String(value).trim() !== ''
    ).length;
    const aggregate = group.aggregates[index];
    return (
      contributors < MINIMUM_ANALYSIS_GROUP_SIZE ||
      (['count', 'countDistinct'].includes(metric.fn) && aggregate < MINIMUM_ANALYSIS_GROUP_SIZE)
    );
  });
  return smallGroup || smallMetric ? metrics.map(() => SUPPRESSED_ANALYSIS_CELL) : group.aggregates;
}
