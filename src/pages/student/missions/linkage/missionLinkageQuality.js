import { getLinkageColumnRestriction, SUPPRESSED_LINKAGE_CELL } from './missionLinkagePrivacy.js';

export function getLinkageResultReadiness(result, config) {
  if (!Array.isArray(result?.rows) || !Array.isArray(result?.columns))
    return {
      canComplete: false,
      title: '연계 실행이 필요합니다.',
      message: '현재 조건으로 연계를 실행한 후 결과를 확인해 주세요.',
    };
  if (!result.rows.length) {
    const empty =
      result.sources?.filter(source => source.inputRows === 0).map(source => source.name) ?? [];
    const missing = result.sources?.some(source => source.missingKeyGroups > 0);
    return {
      canComplete: false,
      title: '연계 결과가 0행입니다.',
      message: empty.length
        ? `${empty.join(' · ')}에 처리할 데이터가 없습니다. 전처리 결과를 확인해 주세요.`
        : `공통 연결 조건을 모두 만족하는 데이터가 없습니다. 연결 컬럼의 의미·값·유형을 확인해 주세요.${missing ? ' 연결 컬럼에 결측값이 있는 그룹은 일치 대상에서 제외됩니다.' : ''}${config?.joinType === 'inner' ? ' 기준 데이터를 유지해야 한다면 연계 방식을 검토해 주세요.' : ''}`,
    };
  }
  const aliases = Object.values(config?.aggregations ?? {}).flatMap(metrics =>
    metrics.map(metric => metric.alias?.trim())
  );
  const indices = aliases.map(alias => result.columns.indexOf(alias)).filter(index => index >= 0);
  const usable = indices.filter(index =>
    result.rows.some(row => typeof row[index] === 'number' && Number.isFinite(row[index]))
  );
  if (!usable.length) {
    const suppressed = indices.some(index =>
      result.rows.some(row => row[index] === SUPPRESSED_LINKAGE_CELL)
    );
    return {
      canComplete: false,
      title: '분석 가능한 집계값이 없습니다.',
      message: suppressed
        ? '집계값이 최소 집계 기준에 따라 표시 제한되었거나 비어 있습니다. 집계 범위를 넓히고 공개 가능한 지표를 선택해 다시 실행해 주세요.'
        : '집계 대상 값이 비어 있거나 연결된 대상 값이 없습니다. 집계 컬럼과 공통 연결 조건을 확인해 주세요.',
    };
  }
  return {
    canComplete: true,
    title: '',
    message:
      usable.length < indices.length
        ? '일부 지표에 분석 가능한 집계값이 없습니다. 결측값·표시 제한 및 연결 기준을 확인해 주세요.'
        : '',
  };
}

export function getSingleDatasetSkipReadiness(input) {
  if (!input?.rows?.length)
    return { allowed: false, reason: '전처리 결과에 데이터가 없어 연계를 생략할 수 없습니다.' };
  const indices = input.columns.flatMap((column, index) =>
    getLinkageColumnRestriction(input, column) ? [] : [index]
  );
  if (
    !indices.length ||
    !input.rows.some(row =>
      indices.some(
        index => row[index] !== null && row[index] !== undefined && String(row[index]).trim() !== ''
      )
    )
  )
    return {
      allowed: false,
      reason: '분석에 사용할 수 있는 데이터가 없습니다. 전처리 결과와 컬럼 역할을 확인해 주세요.',
    };
  return { allowed: true, reason: '' };
}

export function getLinkageAggregationWarning(input, metric) {
  if (!metric.column || !metric.fn || metric.column === '__rows__') return '';
  if (
    ['sum', 'avg'].includes(metric.fn) &&
    /연도|년도|기준년|날짜|일자|일시|year|date/i.test(metric.column)
  )
    return '연도·날짜의 합계나 평균은 일반적으로 분석 의미가 없습니다. 연결 기준으로 사용하거나 개수·최솟값·최댓값을 검토해 주세요.';
  if (/비율|률|율|%|ratio|rate|percent/i.test(metric.column)) {
    if (metric.fn === 'sum')
      return '비율을 단순 합산하면 해석이 어려울 수 있습니다. 분자·분모의 합계를 이용한 비율 계산이 적절한지 확인해 주세요.';
    if (metric.fn === 'avg')
      return '비율의 단순 평균은 분모의 크기가 다르면 왜곡될 수 있습니다. 같은 기준·단위인지 확인하고 필요하면 분자·분모로 재계산해 주세요.';
  }
  return '';
}
