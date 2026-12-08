import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  getLinkageKeySamples,
  getLinkageKeyExplanation,
  getLinkageConnectionState,
} from '../src/pages/student/missions/linkage/missionLinkageKeyPreview.js';

const table = (id, column, values) => ({
  ...createPreprocessingTable(
    [column],
    values.map(value => [value])
  ),
  id,
  name: id,
});

test('connection samples are distinct, skip missing values and include at most three examples', () => {
  const input = table('A', '지역', ['', null, '신북읍', '신북읍', '동면', '동내면', '다른 지역']);
  assert.deepEqual(getLinkageKeySamples(input, '지역'), ['신북읍', '동면', '동내면']);
  assert.deepEqual(getLinkageKeySamples(input, '없는 컬럼'), []);
});

test('restricted or mixed columns do not disclose values through connection samples or explanations', () => {
  const personal = {
    ...table('A', '식별정보', ['private-id']),
    classifications: { 식별정보: 'identifier' },
  };
  assert.deepEqual(getLinkageKeySamples(personal, '식별정보'), []);
  assert.equal(
    JSON.stringify(getLinkageKeyExplanation([personal], { baseColumn: '식별정보' })).includes(
      'private-id'
    ),
    false
  );
  const mixed = { ...table('A', '값', ['private-id']), types: { 값: 'mixed' } };
  assert.deepEqual(getLinkageKeySamples(mixed, '값'), []);
});

test('explanations find actual common values independent of row order and explain missing matches', () => {
  const a = table('시설', '지역', ['신북읍', '동면']);
  const b = table('인구', '지역', ['동면', '신북읍']);
  const key = { baseColumn: '지역', targets: { 인구: '지역' } };
  const explanation = getLinkageKeyExplanation([a, b], key);
  assert.equal(explanation.title, '같은 지역의 데이터를 연결합니다.');
  assert.match(explanation.detail, /시설의 ‘신북읍’/);
  assert.match(explanation.detail, /인구의 ‘신북읍’/);
  assert.match(
    getLinkageKeyExplanation([a, table('인구', '지역', ['없는 지역'])], key).detail,
    /일치하는 값이 없습니다/
  );
  assert.match(getLinkageKeyExplanation([a, b], { ...key, targets: {} }).title, /선택/);
});

test('example matching respects numeric and date normalization and identifier leading zeros', () => {
  const numericA = table('A', '값', ['1,000']);
  const numericB = table('B', '값', [1000]);
  const key = { baseColumn: '값', targets: { B: '값' } };
  assert.match(getLinkageKeyExplanation([numericA, numericB], key).detail, /‘1,000’/);
  const dateA = table('A', '날짜', ['2025/1/2']);
  const dateB = table('B', '날짜', ['2025-01-02']);
  assert.match(
    getLinkageKeyExplanation([dateA, dateB], { baseColumn: '날짜', targets: { B: '날짜' } }).detail,
    /‘2025-01-02’/
  );
  const idA = table('A', '지역코드', ['001']);
  const idB = table('B', '지역코드', ['1']);
  assert.match(
    getLinkageKeyExplanation([idA, idB], { baseColumn: '지역코드', targets: { B: '지역코드' } })
      .detail,
    /일치하는 값이 없습니다/
  );
});

test('each target has an independent pending or configured connection state', () => {
  const inputs = ['a', 'b', 'c'].map(id => table(id, '그룹', ['A', 'B']));
  const config = {
    baseDatasetId: 'a',
    keys: [{ baseColumn: '그룹', targets: { b: '그룹', c: '' } }],
  };
  const pending = getLinkageConnectionState(inputs, config, 0);
  assert.equal(pending.state, 'pending');
  assert.deepEqual(
    pending.connections.map(item => item.state),
    ['complete', 'pending']
  );
  config.keys[0].targets.c = '그룹';
  const complete = getLinkageConnectionState(inputs, config, 0);
  assert.equal(complete.state, 'complete');
  assert.deepEqual(
    complete.connections.map(item => item.state),
    ['complete', 'complete']
  );
});

test('incompatible saved targets show an invalid branch without changing a valid peer', () => {
  const inputs = [table('a', '그룹', [10]), table('b', '그룹', ['A']), table('c', '그룹', [20])];
  const config = {
    baseDatasetId: 'a',
    keys: [{ baseColumn: '그룹', targets: { b: '그룹', c: '그룹' } }],
  };
  const result = getLinkageConnectionState(inputs, config, 0);
  assert.equal(result.state, 'invalid');
  assert.deepEqual(
    result.connections.map(item => item.state),
    ['invalid', 'complete']
  );
  assert.match(result.connections[0].error, /유형을 맞춰/);
});

test('an empty base does not mark incompatible target families as configured', () => {
  const inputs = [table('a', '그룹', [null]), table('b', '그룹', [10]), table('c', '그룹', ['A'])];
  const config = {
    baseDatasetId: 'a',
    keys: [{ baseColumn: '그룹', targets: { b: '그룹', c: '그룹' } }],
  };
  const result = getLinkageConnectionState(inputs, config, 0);
  assert.equal(result.state, 'invalid');
  assert.deepEqual(
    result.connections.map(item => item.state),
    ['invalid', 'invalid']
  );
});

test('single-dataset grouping and restricted columns use the same connection validation', () => {
  const input = table('a', '그룹', ['A', 'B']);
  const config = { baseDatasetId: 'a', keys: [{ baseColumn: '그룹', targets: {} }] };
  assert.equal(getLinkageConnectionState([input], config, 0).state, 'complete');
  assert.equal(
    getLinkageConnectionState([input], { ...config, keys: [{ baseColumn: '', targets: {} }] }, 0)
      .state,
    'pending'
  );
  const restricted = { ...input, roles: { 그룹: 'identifier' } };
  const result = getLinkageConnectionState([restricted], config, 0);
  assert.equal(result.state, 'invalid');
  assert.match(result.error, /개인 식별/);
});
