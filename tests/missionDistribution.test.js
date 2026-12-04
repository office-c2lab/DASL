import test from 'node:test';
import assert from 'node:assert/strict';
import { buildColumnDistribution } from '../src/pages/student/missions/missionDistribution.js';
import { getQualityReference } from '../src/pages/student/missions/missionQualityReview.js';

function analyze(values) {
  const present = values.filter(value => value !== '');
  const frequencies = new Map();
  present.forEach(value => frequencies.set(value, (frequencies.get(value) ?? 0) + 1));
  const numericValues = present.map(Number);
  return buildColumnDistribution({
    frequencies,
    numericValues,
    isNumeric: present.length > 0 && numericValues.every(Number.isFinite),
    totalCount: values.length,
    missingCount: values.length - present.length,
  });
}
const total = distribution => distribution.data.reduce((sum, item) => sum + item.count, 0);

test('empty columns preserve missing counts without chart values', () => {
  const result = analyze(['', '', '']);
  assert.equal(result.kind, 'empty');
  assert.equal(result.missingCount, 3);
  assert.equal(result.validCount, 0);
  assert.deepEqual(result.data, []);
});
test('constant numeric values produce one exact-value group', () => {
  const result = analyze(['7', '7', '', '7']);
  assert.equal(result.kind, 'numeric');
  assert.equal(result.discrete, true);
  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].count, 3);
});
test('numeric bins count negative values, decimal boundaries, and the maximum', () => {
  const result = analyze(['-5', '-2.5', '0', '2.5', '5', '']);
  assert.deepEqual(
    result.data.map(bin => bin.count),
    [2, 1, 2]
  );
  assert.equal(result.data[0].lower, -5);
  assert.equal(result.data.at(-1).upper, 5);
  assert.equal(total(result), result.validCount);
});
test('category tails are combined without dropping rows or a literal 기타 value', () => {
  const result = analyze([
    '기타',
    '기타',
    ...Array.from({ length: 12 }, (_, index) => `지역${index}`),
    '',
  ]);
  assert.equal(result.kind, 'categorical');
  assert.equal(result.distinctCount, 13);
  assert.equal(result.data.length, 11);
  assert.equal(result.data[0].label, '기타');
  assert.equal(result.data[0].count, 2);
  assert.equal(result.data.at(-1).count, 3);
  assert.equal(total(result), 14);
});
test('mixed columns keep numeric-looking and nonnumeric categories together', () => {
  const result = analyze(['1', '2', '확인 중', '1']);
  assert.equal(result.kind, 'categorical');
  assert.equal(total(result), 4);
  assert.ok(result.data.some(item => item.label === '확인 중'));
});
test('extreme finite numbers keep finite histogram boundaries', () => {
  const result = analyze(['-1e308', '0', '1e308']);
  assert.equal(total(result), 3);
  assert.ok(result.data.every(bin => Number.isFinite(bin.lower) && Number.isFinite(bin.upper)));
});
test('adjacent floating-point values remain distinct instead of creating empty-width bins', () => {
  const result = analyze(['1', String(1 + Number.EPSILON)]);
  assert.equal(result.discrete, true);
  assert.equal(new Set(result.data.map(item => item.label)).size, 2);
  assert.equal(total(result), 2);
});
test('large columns are counted without spreading values onto the call stack', () => {
  const result = analyze(Array.from({ length: 150000 }, (_, index) => String(index % 100)));
  assert.ok(result.data.length <= 10);
  assert.equal(total(result), 150000);
});
test('quality review references use the selected column distribution', () => {
  const distribution = analyze(['A', 'B', 'B', '']);
  const reference = getQualityReference(
    { rowCount: 4, profiles: [{ name: '지역', distribution }] },
    '지역',
    'distribution'
  );
  assert.deepEqual(
    reference.map(item => item.value),
    [4, 2, 1]
  );
});
