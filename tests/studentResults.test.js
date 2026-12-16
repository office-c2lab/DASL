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
    getStudentResults(missions, { query: '공공시설', status: 'reviewed' }).map(item => item.id),
    ['review1']
  );
  assert.deepEqual(getStudentResults(missions, { query: '공공시설', status: 'submitted' }), []);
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

const { getStudentResultMissions } = await import('../src/pages/student/results/studentResults.js');
const { getStudentRoundResult } =
  await import('../src/pages/student/results/studentResultRounds.js');
const { getStudentMissionList, getStudentMissionListStatus } =
  await import('../src/pages/student/missions/list/studentMissionList.js');
const { getStudentResultRoundsPath, getStudentResultDetailPath } =
  await import('../src/routes/studentResultNavigation.js');

const record = { id: 'mission', title: '미션 분석', professor: '김 교수' };
const records = [
  { ...record, roundNumber: 3, status: 'inProgress' },
  {
    ...record,
    roundNumber: 1,
    status: 'submitted',
    archived: true,
    submittedAt: '2026-12-01T00:00:00Z',
  },
  {
    ...record,
    roundNumber: 2,
    status: 'reviewed',
    archived: true,
    submittedAt: '2026-12-02T00:00:00Z',
    feedback: { content: '2회차 검토', reviewedAt: '2026-12-03T00:00:00Z' },
  },
  {
    id: 'other',
    title: '다른 미션',
    professor: '이 교수',
    roundNumber: 1,
    status: 'submitted',
    submittedAt: '2026-12-04T00:00:00Z',
  },
  { id: 'not-started', title: '미진행', status: 'notStarted' },
];

test('mission completion never removes an assigned mission from the practice list', () => {
  for (const status of ['notStarted', 'inProgress', 'submitted', 'reviewed']) {
    const current = { ...record, status };
    assert.deepEqual(getStudentMissionList([current]), [current]);
    assert.equal(
      getStudentMissionListStatus(current),
      status === 'notStarted' ? 'notStarted' : 'inProgress'
    );
  }
  assert.equal(getStudentMissionList(records, { status: 'inProgress' }).length, 4);
});

test('results group submitted rounds by mission before filtering and never include unfinished rounds', () => {
  const before = structuredClone(records);
  const grouped = getStudentResultMissions(records);
  assert.deepEqual(
    grouped.map(item => item.id),
    ['other', 'mission']
  );
  const mission = grouped.find(item => item.id === 'mission');
  assert.equal(mission.roundCount, 2);
  assert.deepEqual(
    mission.rounds.map(item => item.roundNumber),
    [2, 1]
  );
  assert.equal(mission.status, undefined);
  assert.equal(mission.rounds[0].status, 'reviewed');
  assert.equal(mission.rounds[1].status, 'submitted');
  assert.deepEqual(
    getStudentResultMissions(records, { query: '김 교수' }).map(item => item.id),
    ['mission']
  );
  assert.equal(getStudentResultMissions([records[1], records[1]])[0].roundCount, 1);
  assert.deepEqual(records, before);
});

test('round selection reads only the chosen saved submission and feedback without altering live work', () => {
  const key = JSON.stringify(['student', 'mission']);
  const first = {
    id: 'first',
    submittedAt: records[1].submittedAt,
    report: { interpretation: '1회차 결과' },
  };
  const second = {
    id: 'second',
    submittedAt: records[2].submittedAt,
    report: { interpretation: '2회차 결과' },
  };
  const live = {
    id: 'live-draft',
    submittedAt: '2026-12-05T00:00:00Z',
    report: { interpretation: '진행 중인 결과' },
  };
  const data = {
    studentPracticeRounds: {
      [key]: {
        currentNumber: 3,
        history: [
          { number: 1, mission: record, submittedAt: first.submittedAt, submission: first },
          {
            number: 2,
            mission: record,
            submittedAt: second.submittedAt,
            submission: second,
            review: records[2].feedback,
          },
        ],
      },
    },
    practiceReviews: { [key]: { submittedAt: live.submittedAt, content: '다른 회차 의견' } },
  };
  const submissions = { [key]: [live] };
  const before = structuredClone({ data, submissions });
  const source = { records, data, submissions, studentId: 'student', missionId: 'mission' };
  const one = getStudentRoundResult({ ...source, roundNumber: 1 });
  const two = getStudentRoundResult({ ...source, roundNumber: 2 });
  assert.equal(one.submission, first);
  assert.equal(one.feedback, undefined);
  assert.equal(two.submission, second);
  assert.equal(two.feedback.content, '2회차 검토');
  for (const roundNumber of [0, -1, 1.5, 3, 99, 'invalid'])
    assert.equal(getStudentRoundResult({ ...source, roundNumber }), null);
  assert.equal(
    getStudentRoundResult({ ...source, studentId: 'someone-else', roundNumber: 1 }),
    null
  );
  assert.deepEqual({ data, submissions }, before);
});

test('current completed results retain a distinct snapshot from archived rounds', () => {
  const key = JSON.stringify(['student', 'mission']);
  const submitted = {
    id: 'current',
    submittedAt: '2026-12-05T00:00:00Z',
    report: { interpretation: '새 제출' },
  };
  const currentRecords = [
    { ...record, roundNumber: 3, status: 'submitted', submittedAt: submitted.submittedAt },
    ...records.slice(1),
  ];
  const detail = getStudentRoundResult({
    records: currentRecords,
    studentId: 'student',
    missionId: 'mission',
    roundNumber: 3,
    data: { studentPracticeRounds: { [key]: { currentNumber: 3, history: [] } } },
    submissions: { [key]: [submitted] },
  });
  assert.equal(detail.submission, submitted);
  assert.equal(detail.mission.roundNumber, 3);
});

test('result routes lead through mission round selection to a specific round', () => {
  assert.equal(getStudentResultRoundsPath('mission id'), '/student/results/mission%20id');
  assert.equal(
    getStudentResultDetailPath('mission id', 2),
    '/student/results/mission%20id/rounds/2'
  );
});
