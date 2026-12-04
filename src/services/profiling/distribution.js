const MAX_CATEGORIES = 10;
const MAX_BINS = 10;
const shortNumber = value => value.toLocaleString('ko-KR', { maximumSignificantDigits: 6 });

function rangeLabel(lower, upper) {
  const start = shortNumber(lower);
  const end = shortNumber(upper);
  return start === end && lower !== upper ? `${lower} ~ ${upper}` : `${start} ~ ${end}`;
}

export function buildColumnDistribution({
  frequencies,
  numericValues,
  isNumeric,
  totalCount,
  missingCount,
}) {
  const validCount = totalCount - missingCount;
  const base = { validCount, missingCount, distinctCount: frequencies.size };
  if (!validCount) return { ...base, kind: 'empty', data: [] };
  if (!isNumeric) {
    const ordered = [...frequencies].sort((a, b) => b[1] - a[1]);
    const data = ordered.slice(0, MAX_CATEGORIES).map(([value, count], index) => ({
      key: `value-${index}`,
      label: value.length > 200 ? `${value.slice(0, 200)}…` : value,
      count,
    }));
    if (ordered.length > MAX_CATEGORIES)
      data.push({
        key: 'remaining-values',
        label: `그 외 ${ordered.length - MAX_CATEGORIES}개 값`,
        count: ordered.slice(MAX_CATEGORIES).reduce((sum, [, count]) => sum + count, 0),
      });
    const modeLabel = ordered[0][0];
    return {
      ...base,
      kind: 'categorical',
      data,
      mode: {
        label: modeLabel.length > 200 ? `${modeLabel.slice(0, 200)}…` : modeLabel,
        count: ordered[0][1],
        tieCount: ordered.filter(([, count]) => count === ordered[0][1]).length,
      },
    };
  }

  const min = numericValues.reduce((value, next) => Math.min(value, next), Infinity);
  const max = numericValues.reduce((value, next) => Math.max(value, next), -Infinity);
  if (min === max)
    return {
      ...base,
      kind: 'numeric',
      min,
      max,
      discrete: true,
      data: [{ key: 'bin-0', label: shortNumber(min), lower: min, upper: max, count: validCount }],
    };
  const binCount = Math.min(MAX_BINS, frequencies.size, Math.ceil(Math.sqrt(validCount)));
  const scale = Math.max(1, Math.abs(min), Math.abs(max));
  const data = Array.from({ length: binCount }, (_, index) => {
    const lowerFraction = index / binCount;
    const upperFraction = (index + 1) / binCount;
    const lower = min * (1 - lowerFraction) + max * lowerFraction;
    const upper = min * (1 - upperFraction) + max * upperFraction;
    return { key: `bin-${index}`, label: rangeLabel(lower, upper), lower, upper, count: 0 };
  });
  // Adjacent floating-point values may have no representable boundary between them.
  if (data.some(bin => bin.lower >= bin.upper)) {
    const counts = new Map();
    numericValues.forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1));
    return {
      ...base,
      kind: 'numeric',
      min,
      max,
      discrete: true,
      data: [...counts]
        .sort((a, b) => a[0] - b[0])
        .map(([value, count], index) => ({
          key: `value-${index}`,
          label: String(value),
          lower: value,
          upper: value,
          count,
        })),
    };
  }
  for (const value of numericValues) {
    const position = (value / scale - min / scale) / (max / scale - min / scale);
    const index = Math.max(0, Math.min(binCount - 1, Math.floor(position * binCount)));
    data[index].count += 1;
  }
  return { ...base, kind: 'numeric', min, max, data };
}

export function getDistributionSummary(distribution) {
  const summary = [
    { label: '유효 데이터', value: distribution.validCount, unit: '개' },
    { label: '결측값', value: distribution.missingCount, unit: '개' },
  ];
  if (distribution.kind === 'numeric')
    return [
      ...summary,
      { label: '최솟값', value: distribution.min ?? distribution.data[0]?.lower ?? null },
      { label: '최댓값', value: distribution.max ?? distribution.data.at(-1)?.upper ?? null },
    ];
  const mode = distribution.mode;
  const modeLabel =
    mode?.label ?? distribution.data.find(item => item.key !== 'remaining-values')?.label ?? null;
  return [
    ...summary,
    { label: '고유값', value: distribution.distinctCount, unit: '개' },
    {
      label: '최빈값',
      value:
        modeLabel !== null && mode?.tieCount > 1
          ? `${modeLabel} 외 ${mode.tieCount - 1}개`
          : modeLabel,
    },
  ];
}
