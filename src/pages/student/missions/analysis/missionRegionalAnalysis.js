import {
  parseProfilingNumber,
  profilingText,
} from '../../../../services/profiling/profilingTypes.js';
import {
  getLinkageColumnRestriction,
  SUPPRESSED_LINKAGE_CELL,
} from '../linkage/missionLinkagePrivacy.js';

export function getRegionalColumnError(source, column) {
  if (!source.columns.includes(column)) return '지역 기준 컬럼을 선택해 주세요.';
  const restriction = getLinkageColumnRestriction(source, column);
  if (restriction) return restriction;
  const type = source.types?.[column] ?? source.columnTypes?.[column];
  const geographic =
    /지역|구역|행정동|읍면동|시군구|시도명|시도코드|주소|우편|권역|생활권|소재지|region|district|province|city|country|location|postal|area[ _]?code/i.test(
      column
    );
  const measurement =
    /인구|금액|합계|평균|비율|개수|면적|건수|이용|수량|rate|count|amount|total|mean|average/i.test(
      column
    );
  const code = /코드|code/i.test(column);
  if (
    !geographic ||
    measurement ||
    !(['text', 'identifier'].includes(type) || (code && ['integer', 'real'].includes(type)))
  )
    return '지역명 또는 지역 코드 컬럼을 선택해 주세요.';
  return '';
}
export const getRegionalColumnOptions = target =>
  target.source.columns.map(column => {
    const reason = getRegionalColumnError(target.source, column);
    return {
      value: column,
      label: `${column}${reason ? ` · ${reason}` : ''}`,
      disabled: Boolean(reason),
    };
  });

export function addRegionalGaps(result) {
  const groupColumns = result.groupColumns ?? [result.columns[0]];
  if (groupColumns.length > 1) {
    const groups = new Map();
    for (const row of result.rows) {
      const values = row.slice(1, groupColumns.length);
      const token = JSON.stringify(values);
      if (!groups.has(token)) groups.set(token, { values, rows: [] });
      groups.get(token).rows.push([row[0], ...row.slice(groupColumns.length)]);
    }
    const metricColumns = result.columns.slice(groupColumns.length);
    const empty = addRegionalGaps({ columns: [groupColumns[0], ...metricColumns], rows: [] });
    const compared = [...groups.values()].map(group => ({
      ...group,
      result: addRegionalGaps({ columns: [groupColumns[0], ...metricColumns], rows: group.rows }),
    }));
    return {
      ...result,
      columns: [...groupColumns, ...empty.columns.slice(1)],
      rows: compared
        .flatMap(group => group.result.rows.map(row => [row[0], ...group.values, ...row.slice(1)]))
        .slice(0, 1000),
      truncated: result.truncated || result.rows.length > 1000,
      regionalGaps: {
        basis: 'mean-of-regional-aggregates',
        totalRegions: new Set(result.rows.map(row => JSON.stringify(row[0]))).size,
        metrics: compared.flatMap(group =>
          group.result.regionalGaps.metrics.map(metric => ({
            ...metric,
            column: `${metric.column} · ${groupColumns
              .slice(1)
              .map((column, index) => `${column}: ${profilingText(group.values[index]) || '빈 값'}`)
              .join(' · ')}`,
          }))
        ),
      },
    };
  }
  const names = new Set(result.columns);
  const unique = name => {
    let value = name,
      number = 2;
    while (names.has(value)) value = `${name} (${number++})`;
    names.add(value);
    return value;
  };
  const metrics = result.columns.slice(1).map((column, index) => {
    const points = result.rows.flatMap(row => {
      const value =
        row[index + 1] === SUPPRESSED_LINKAGE_CELL ? null : parseProfilingNumber(row[index + 1]);
      return value === null ? [] : [{ region: profilingText(row[0]) || '빈 값', value }];
    });
    const mean = points.length
      ? points.reduce((sum, point) => sum + point.value / points.length, 0)
      : null;
    const min = points.length ? points.reduce((a, b) => (a.value <= b.value ? a : b)) : null;
    const max = points.length ? points.reduce((a, b) => (a.value >= b.value ? a : b)) : null;
    const gap = min && max ? max.value - min.value : null;
    return {
      column,
      mean,
      comparedRegions: points.length,
      min,
      max,
      absoluteGap: Number.isFinite(gap) ? gap : null,
      differenceColumn: unique(`${column} · 지역 평균 대비 차이`),
      rateColumn: unique(`${column} · 차이율 (%)`),
    };
  });
  const rows = result.rows.map(row => [
    row[0],
    ...metrics.flatMap((metric, index) => {
      const raw = row[index + 1];
      if (raw === SUPPRESSED_LINKAGE_CELL) return [raw, raw, raw];
      const value = parseProfilingNumber(raw);
      const difference = value === null || metric.mean === null ? null : value - metric.mean;
      const rate =
        difference === null || !metric.mean ? null : (difference / Math.abs(metric.mean)) * 100;
      return [
        raw,
        Number.isFinite(difference) ? difference : null,
        Number.isFinite(rate) ? rate : null,
      ];
    }),
  ]);
  return {
    ...result,
    columns: [
      result.columns[0],
      ...metrics.flatMap(metric => [metric.column, metric.differenceColumn, metric.rateColumn]),
    ],
    rows: rows.slice(0, 1000),
    truncated: rows.length > 1000,
    regionalGaps: { basis: 'mean-of-regional-aggregates', totalRegions: rows.length, metrics },
  };
}
