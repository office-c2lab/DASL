import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreprocessingTable } from '../src/pages/student/missions/preprocessing/missionPreprocessing.js';
import {
  createLinkageConfig,
  runMissionLinkage,
} from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import { getLinkageMeaningWarnings } from '../src/pages/student/missions/linkage/missionLinkageKeyPreview.js';
import { getLinkagePreviewState } from '../src/pages/student/missions/linkage/missionLinkagePreviewState.js';

const input = (id, column, value) => ({
  ...createPreprocessingTable(
    [column],
    Array.from({ length: 5 }, () => [value])
  ),
  id,
  name: id,
});
const preview = (inputs, config) => {
  try {
    return { result: runMissionLinkage(inputs, config), error: '' };
  } catch (error) {
    return { result: null, error: error.message };
  }
};

test('same-type columns with different known meanings warn without blocking valid calculations', () => {
  const inputs = [input('시설', '설치연도', 2012), input('인구', '남성', 2012)];
  const config = createLinkageConfig(inputs);
  config.keys = [{ baseColumn: '설치연도', targets: { 인구: '남성' } }];
  config.aggregations = Object.fromEntries(
    inputs.map(item => [item.id, [{ column: '__rows__', fn: 'count', alias: `${item.id} 행 수` }]])
  );
  const warnings = getLinkageMeaningWarnings(inputs, config.keys[0]);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /서로 다른 의미/);
  assert.doesNotThrow(() => runMissionLinkage(inputs, config));
});

test('known synonymous names and normalized equal names do not trigger false semantic warnings', () => {
  for (const [left, right] of [
    ['지역', '행정구역명'],
    ['기준 연도', '기준연도'],
  ]) {
    const inputs = [input('a', left, 'A'), input('b', right, 'A')];
    assert.deepEqual(
      getLinkageMeaningWarnings(inputs, { baseColumn: left, targets: { b: right } }),
      []
    );
  }
  assert.equal(
    getLinkageMeaningWarnings([input('a', '설치연도', 2012), input('b', '지역', 'A')], {
      baseColumn: '설치연도',
      targets: { b: '지역' },
    }).length,
    0
  );
});

test('preview distinguishes missing inputs, invalid conditions and a valid expected result', () => {
  const inputs = [input('a', '지역', 'A'), input('b', '지역', 'A')];
  const config = createLinkageConfig(inputs);
  assert.equal(getLinkagePreviewState(inputs, config, preview(inputs, config)).state, 'pending');
  for (const item of inputs)
    config.aggregations[item.id] = [{ column: '__rows__', fn: 'count', alias: `${item.id} 행 수` }];
  assert.equal(getLinkagePreviewState(inputs, config, preview(inputs, config)).state, 'ready');
  config.aggregations.b[0].alias = 'a 행 수';
  const invalid = getLinkagePreviewState(inputs, config, preview(inputs, config));
  assert.equal(invalid.state, 'invalid');
  assert.match(invalid.message, /중복/);
  config.aggregations.b[0].alias = undefined;
  assert.equal(getLinkagePreviewState(inputs, config, preview(inputs, config)).state, 'pending');
});

test('selected incompatible keys are invalid even when aggregation fields are not yet filled', () => {
  const inputs = [input('a', '연도', 2012), input('b', '지역', 'A')];
  const config = createLinkageConfig(inputs);
  config.keys = [{ baseColumn: '연도', targets: { b: '지역' } }];
  assert.equal(getLinkagePreviewState(inputs, config, preview(inputs, config)).state, 'invalid');
});
