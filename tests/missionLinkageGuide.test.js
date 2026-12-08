import test from 'node:test';
import assert from 'node:assert/strict';
import { linkageAggregateOptions } from '../src/pages/student/missions/linkage/missionLinkageEngine.js';
import {
  calculateLinkageGuideExample,
  linkageFunctionGuides,
} from '../src/pages/student/missions/linkage/linkageFunctionGuide.js';

test('all aggregation functions have guide examples calculated by the real engine', () => {
  assert.deepEqual(
    linkageFunctionGuides.map(guide => guide.fn).sort(),
    linkageAggregateOptions.map(option => option.value).sort()
  );
  const expected = { sum: 600, avg: 40, count: 2, countDistinct: 2, min: 100, max: 300 };
  for (const guide of linkageFunctionGuides)
    assert.equal(calculateLinkageGuideExample(guide), expected[guide.fn]);
});
