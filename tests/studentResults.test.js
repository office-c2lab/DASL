import test from 'node:test';
import assert from 'node:assert/strict';
import { getStudentResults, resultTabs } from '../src/pages/student/results/studentResults.js';
import { getStudentMissionDestination } from '../src/routes/studentMissionNavigation.js';

const missions = [
  { id: 'active', title: '진행 중', status: 'inProgress' },
  {
    id: 'pending',
    title: '생활환경 분석',
    category: '인구·사회',
    professor: '김 교수',
    status: 'submitted',
    submittedAt: '2026-12-15T01:19:00Z',
  },
  {
    id: 'review1',
    title: '공공시설 분석',
    category: '공공시설',
    professor: '이 교수',
    status: 'reviewed',
    submittedAt: '2026-12-14T11:30:00Z',
  },
  {
    id: 'review2',
    title: '교통 분석',
    category: '교통',
    professor: '김 교수',
    status: 'reviewed',
    submittedAt: '2026-12-13T11:30:00Z',
  },
  { id: 'not-started', title: '시작 전', status: 'notStarted' },
];

test('merged result tabs include reviewed submissions without double-counting and exclude active work', () => {
  assert.deepEqual(
    resultTabs.map(tab => getStudentResults(missions, { status: tab.key }).length),
    [3, 1, 2]
  );
  assert.deepEqual(
    getStudentResults(missions).map(item => item.id),
    ['pending', 'review1', 'review2']
  );
  assert.equal(missions[0].id, 'active');
});

test('search works within review state and sorting does not mutate the source', () => {
  assert.deepEqual(
    getStudentResults(missions, { category: '공공시설', status: 'reviewed' }).map(item => item.id),
    ['review1']
  );
  assert.deepEqual(getStudentResults(missions, { category: '공공시설', status: 'submitted' }), []);
  assert.deepEqual(
    getStudentResults(missions, { status: 'reviewed', query: ' 김 교수 ' }).map(item => item.id),
    ['review2']
  );
  assert.deepEqual(
    getStudentResults(missions, { query: '공공시설' }).map(item => item.id),
    ['review1']
  );
  assert.deepEqual(getStudentResults([], { status: 'reviewed' }), []);
  assert.equal(getStudentResults(missions, { sort: 'title' })[0].id, 'review1');
});

test('result and feedback actions open the corresponding submitted-result tab', () => {
  assert.equal(
    getStudentMissionDestination('mission id', 'result').to,
    '/student/missions/mission%20id/submission?view=result'
  );
  assert.equal(
    getStudentMissionDestination('mission id', 'feedback').to,
    '/student/missions/mission%20id/submission?view=feedback'
  );
});
