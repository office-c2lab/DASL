import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areLinkageTypesCompatible,
  getLinkageColumnOptions,
  updateLinkageKeyColumn,
} from '../src/pages/student/missions/linkage/missionLinkageColumns.js';
import { validateLinkageConfig } from '../src/pages/student/missions/linkage/missionLinkageEngine.js';

const types = {
  비고: 'text',
  지역: 'identifier',
  기준연도: 'integer',
  인구: 'real',
  날짜: 'date',
  공개: 'boolean',
  혼합: 'mixed',
  빈값: 'empty',
};
const table = (id, overrides = {}) => ({
  id,
  name: id,
  columns: Object.keys(types),
  rows: [],
  types: { ...types, ...overrides },
  columnTypes: {},
});
const inputs = [table('a'), table('b')];
const config = {
  datasetIds: ['a', 'b'],
  baseDatasetId: 'a',
  joinType: 'inner',
  keys: [{ id: 'key', baseColumn: '지역', targets: { b: '지역' } }],
  aggregations: {
    a: [{ column: '인구', fn: 'sum', alias: 'A 합계' }],
    b: [{ column: '인구', fn: 'sum', alias: 'B 합계' }],
  },
};

test('key compatibility covers every type and agrees with execution validation', () => {
  const allTypes = ['integer', 'real', 'text', 'identifier', 'date', 'boolean', 'mixed', 'empty'];
  for (const first of allTypes) {
    for (const second of allTypes) {
      const pair = [table('a', { 지역: first }), table('b', { 지역: second })];
      const compatible = areLinkageTypesCompatible([first, second]);
      assert.equal(
        getLinkageColumnOptions(pair, config, 0, 'b').find(option => option.value === '지역')
          .disabled,
        !compatible
      );
      if (compatible) assert.doesNotThrow(() => validateLinkageConfig(pair, config));
      else assert.throws(() => validateLinkageConfig(pair, config), /유형/);
    }
  }
  assert.equal(areLinkageTypesCompatible(['integer', 'real']), true);
  assert.equal(areLinkageTypesCompatible(['text', 'identifier']), true);
  assert.equal(areLinkageTypesCompatible(['date', 'integer']), false);
  assert.equal(areLinkageTypesCompatible(['empty', 'text', 'integer']), false);
});

test('compatible matching names appear first and incompatible options explain why', () => {
  const options = getLinkageColumnOptions(inputs, config, 0, 'b');
  assert.equal(options[0].value, '지역');
  assert.equal(options[0].recommended, true);
  assert.equal(options[0].label, '지역 · 식별 코드');
  assert.equal(options.find(option => option.value === '비고').disabled, false);
  assert.match(options.find(option => option.value === '인구').label, /유형 불일치/);
  assert.match(options.find(option => option.value === '혼합').label, /유형 정리 필요/);
  const normalized = [
    { ...inputs[0], columns: ['지역 코드'], types: { '지역 코드': 'text' } },
    { ...inputs[1], columns: ['지역_코드'], types: { 지역_코드: 'identifier' } },
  ];
  const draft = { ...config, keys: [{ baseColumn: '지역 코드', targets: {} }] };
  assert.equal(getLinkageColumnOptions(normalized, draft, 0, 'b')[0].recommended, true);
});

test('changing the base clears incompatible targets and permits a new compatible choice', () => {
  const before = JSON.stringify(config);
  const next = updateLinkageKeyColumn(inputs, config, 0, 'a', '기준연도');
  assert.equal(next.keys[0].baseColumn, '기준연도');
  assert.equal(next.keys[0].targets.b, '');
  const options = getLinkageColumnOptions(inputs, next, 0, 'b');
  assert.equal(options[0].value, '기준연도');
  assert.equal(options.find(option => option.value === '인구').disabled, false);
  assert.equal(updateLinkageKeyColumn(inputs, next, 0, 'b', '지역'), next);
  const chosen = updateLinkageKeyColumn(inputs, next, 0, 'b', '인구');
  assert.equal(chosen.keys[0].targets.b, '인구');
  assert.doesNotThrow(() => validateLinkageConfig(inputs, chosen));
  assert.equal(JSON.stringify(config), before);
});

test('compatible selections are preserved and composite keys cannot reuse columns', () => {
  const next = updateLinkageKeyColumn(inputs, config, 0, 'a', '비고');
  assert.equal(next.keys[0].targets.b, '지역');
  const composite = {
    ...config,
    keys: [...config.keys, { id: 'second', baseColumn: '기준연도', targets: { b: '기준연도' } }],
  };
  for (const id of ['a', 'b']) {
    const used = getLinkageColumnOptions(inputs, composite, 1, id).find(
      option => option.value === '지역'
    );
    assert.equal(used.disabled, true);
    assert.match(used.label, /사용 중/);
    assert.equal(updateLinkageKeyColumn(inputs, composite, 1, id, '지역'), composite);
  }
});

test('empty base still prevents conflicting target types across three datasets', () => {
  const three = [table('a', { 지역: 'empty' }), ...inputs.slice(1), table('c')];
  const draft = {
    ...config,
    datasetIds: ['a', 'b', 'c'],
    keys: [{ baseColumn: '지역', targets: { b: '지역', c: '' } }],
  };
  assert.equal(
    getLinkageColumnOptions(three, draft, 0, 'c').find(option => option.value === '인구').disabled,
    true
  );
  assert.equal(
    getLinkageColumnOptions(three, draft, 0, 'c').find(option => option.value === '비고').disabled,
    false
  );
});
