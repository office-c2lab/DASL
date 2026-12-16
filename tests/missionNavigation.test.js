import { getStudentMissionList } from '../src/pages/student/missions/list/studentMissionList.js';
import { getStudentResults } from '../src/pages/student/results/studentResults.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  missionSteps,
  studentMissions,
} from '../src/pages/student/missions/shared/studentMissionData.js';
import {
  studentMissionStepDestinations,
  studentMissionNavigation,
  getStudentMissionDestination,
} from '../src/routes/studentMissionNavigation.js';
import { isWideMissionPage } from '../src/routes/pageLayout.js';
import {
  getMissionPracticeState,
  isCompletedMission,
} from '../src/pages/student/missions/shared/missionProgress.js';

test('six mission steps lead directly from preprocessing to analysis and consistent labels', () => {
  assert.deepEqual(missionSteps, [
    '데이터 프로파일링',
    '보안 및 거버넌스 판단',
    '데이터 전처리',
    '데이터 분석',
    '시각화 및 대시보드',
    '결과 작성 및 제출',
  ]);
  assert.deepEqual(studentMissionStepDestinations, [
    'profiling',
    'governance',
    'preprocessing',
    'analysis',
    'visualization',
    'submission',
  ]);
  studentMissionStepDestinations.forEach((destination, index) => {
    const item = getStudentMissionDestination('test mission', destination);
    assert.equal(item.label, missionSteps[index]);
    assert.equal(item.to, `/student/missions/test%20mission/${destination}`);
    assert.equal(isWideMissionPage(item.to), true);
  });
  assert.equal(
    studentMissions.every(mission => mission.totalSteps === 6),
    true
  );
});

test('submitted and reviewed mission summaries retain all six completed steps', () => {
  for (const mission of studentMissions.filter(item =>
    ['submitted', 'reviewed'].includes(item.status)
  )) {
    assert.equal(mission.completedSteps, 6);
    assert.equal(getMissionPracticeState(mission, 'student', [], {}).completedSteps, 6);
  }
});

test('analysis has a wide workspace and removed linkage routes are not mission stages', () => {
  assert.equal(isWideMissionPage('/student/missions/public-facilities/dataset'), false);
  assert.equal(isWideMissionPage('/student/missions/public-facilities/analysis'), true);
  assert.equal(isWideMissionPage('/student/missions/public-facilities/linkage'), false);
  assert.equal(studentMissionStepDestinations.includes('linkage'), false);
});

test('submitted work completes all six steps and returns to the submitted result without affecting other students', () => {
  const mission = { id: 'mission', status: 'inProgress' };
  const submissions = { [JSON.stringify(['student', mission.id])]: [{ id: 'submission1' }] };
  const progress = getMissionPracticeState(mission, 'student', [], {}, {}, { submissions });
  assert.equal(progress.status, 'submitted');
  assert.equal(progress.completedSteps, 6);
  assert.equal(progress.resumeDestination, 'submission');
  assert.equal(progress.hasSubmission, true);
  const other = getMissionPracticeState(mission, 'other', [], {}, {}, { submissions });
  assert.equal(other.status, 'notStarted');
  assert.equal(other.hasSubmission, false);
  assert.equal(
    getMissionPracticeState(
      { ...mission, status: 'reviewed' },
      'student',
      [],
      {},
      {},
      { submissions }
    ).status,
    'reviewed'
  );
});

test('completed missions stay in the mission list and also appear among submitted results', () => {
  const submissions = { [JSON.stringify(['student', 'chuncheon-population'])]: [{ id: 'final' }] };
  const missions = studentMissions.map(mission =>
    getMissionPracticeState(mission, 'student', [], {}, {}, { submissions })
  );
  const list = getStudentMissionList(missions);
  const results = getStudentResults(missions);
  assert.equal(list.length, studentMissions.length);
  assert.ok(list.some(mission => mission.id === 'chuncheon-population'));
  assert.ok(results.some(mission => mission.id === 'chuncheon-population'));
  assert.ok(list.some(mission => mission.status === 'reviewed'));
  assert.ok(results.every(isCompletedMission));
  assert.ok(list.some(mission => !isCompletedMission(mission)));
});

test('missions have no submission deadlines and formerly expired work remains available', () => {
  assert.ok(studentMissions.every(mission => !Object.hasOwn(mission, 'dueDate')));
  const mission = studentMissions.find(item => item.id === 'living-environment');
  const available = getMissionPracticeState(mission, 'student', [], {});
  assert.equal(available.status, 'notStarted');
  assert.equal(available.resumeDestination, 'dataset');
  assert.deepEqual(getStudentMissionList([available]), [available]);
  assert.equal(isCompletedMission(available), false);
});

test('mission navigation has no round menu while preserving the six learning stages', () => {
  assert.equal(Object.hasOwn(studentMissionNavigation, 'rounds'), false);
  assert.equal(
    Object.values(studentMissionNavigation).some(item => /회차/.test(item.label)),
    false
  );
  assert.equal(studentMissionStepDestinations.length, 6);
});
