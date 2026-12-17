import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createApiMissionDraft,
  validateApiMissionDraft,
  missionRequestValues,
} from '../src/pages/professor/missions/missionApiForm.js';

const availableDatasets = [{ id: 'population' }, { id: 'facilities' }];
const detail = {
  mission: {
    id: 'server-mission',
    title: '인구 변화 분석',
    visibility: 'private',
    datasetIds: ['population'],
  },
  overview: {
    background: '지역별 인구 변화를 분석합니다.',
    instructions: [{ title: '인구 비교', description: '지역별 총인구를 비교하세요.' }],
  },
};

test('new API mission forms start blank without inheriting example content', () => {
  const draft = createApiMissionDraft();
  assert.equal(draft.title, '');
  assert.equal(draft.background, '');
  assert.equal(draft.visibility, 'private');
  assert.deepEqual(draft.datasetIds, []);
  assert.deepEqual(
    draft.objectives.map(({ title, description }) => ({ title, description })),
    [{ title: '', description: '' }]
  );
  assert.equal(validateApiMissionDraft(draft, availableDatasets).length, 4);
});

test('editing an API mission keeps the server content independent of unsaved edits', () => {
  const original = structuredClone(detail);
  const draft = createApiMissionDraft(detail);
  assert.deepEqual(validateApiMissionDraft(draft, availableDatasets), []);
  assert.equal(draft.background, detail.overview.background);
  assert.equal(draft.objectives[0].description, detail.overview.instructions[0].description);
  draft.title = '수정한 제목';
  draft.datasetIds.push('facilities');
  draft.objectives[0].description = '수정한 설명';
  assert.deepEqual(detail, original);
  assert.equal(missionRequestValues(draft).goals[0].description, '수정한 설명');
});

test('API mission validation rejects incomplete objectives and unavailable datasets', () => {
  const draft = createApiMissionDraft(detail);
  draft.title = ' ';
  draft.background = ' ';
  draft.objectives[0].description = ' ';
  draft.datasetIds = ['missing'];
  assert.equal(validateApiMissionDraft(draft, availableDatasets).length, 4);
  assert.match(validateApiMissionDraft(draft, availableDatasets).join(' '), /접근 가능 여부/);
  draft.datasetIds = [];
  assert.match(validateApiMissionDraft(draft, availableDatasets).join(' '), /한 개 이상 선택/);
});

test('API mission requests keep background, goals and unique dataset IDs without form metadata', () => {
  const draft = createApiMissionDraft(detail);
  draft.title = '  인구 비교  ';
  draft.background = '  실습 배경 및 역할  ';
  draft.visibility = 'public';
  draft.datasetIds = ['population', 'facilities', 'population'];
  draft.objectives[0].title = '  지역 비교  ';
  draft.objectives[0].description = '  비교 기준 확인  ';
  const original = structuredClone(draft);
  assert.deepEqual(missionRequestValues(draft), {
    name: '인구 비교',
    description: '실습 배경 및 역할',
    is_active: true,
    goals: [{ name: '지역 비교', description: '비교 기준 확인' }],
    dataset_ids: ['population', 'facilities'],
  });
  assert.deepEqual(draft, original);
  draft.visibility = 'private';
  assert.equal(missionRequestValues(draft).is_active, false);
});
