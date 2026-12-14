import test from 'node:test';
import assert from 'node:assert/strict';
import {
  missionSteps,
  studentMissions,
} from '../src/pages/student/missions/shared/studentMissionData.js';
import {
  studentMissionStepDestinations,
  getStudentMissionDestination,
} from '../src/routes/studentMissionNavigation.js';
import { isWideMissionPage } from '../src/routes/pageLayout.js';
import {
  getMissionPracticeState,
  isCompletedMission,
  getMissionListSection,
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

test('active missions and completed results form disjoint lists, including newly submitted work', () => {
  const submissions = { [JSON.stringify(['student', 'chuncheon-population'])]: [{ id: 'final' }] };
  const missions = studentMissions.map(mission =>
    getMissionPracticeState(mission, 'student', [], {}, {}, { submissions })
  );
  const active = missions.filter(mission => !isCompletedMission(mission));
  const completed = missions.filter(isCompletedMission);
  assert.equal(active.length + completed.length, missions.length);
  assert.equal(
    active.some(mission => mission.id === 'chuncheon-population'),
    false
  );
  assert.equal(
    completed.some(mission => mission.id === 'chuncheon-population'),
    true
  );
  assert.equal(
    active.some(mission => isCompletedMission(mission)),
    false
  );
  assert.equal(
    completed.some(mission => mission.status === 'reviewed'),
    true
  );
  assert.equal(
    active.some(mission => mission.status === 'expired'),
    false
  );
  assert.equal(isCompletedMission({ status: 'notStarted' }), false);
  assert.equal(isCompletedMission({ status: 'inProgress' }), false);
});

test('reviewed missions appear only in professor feedback while submitted results stay in My Results', () => {
  const groups = Object.fromEntries(
    ['missions', 'results', 'feedback'].map(section => [
      section,
      studentMissions.filter(mission => getMissionListSection(mission) === section),
    ])
  );
  assert.equal(Object.values(groups).flat().length, studentMissions.length);
  assert.ok(groups.feedback.length > 0);
  assert.ok(groups.results.length > 0);
  assert.ok(groups.feedback.every(mission => mission.status === 'reviewed'));
  assert.ok(groups.results.every(mission => mission.status === 'submitted'));
  assert.ok(groups.missions.every(mission => !isCompletedMission(mission)));
  const reviewed = groups.feedback[0];
  assert.ok(reviewed.feedback.content.trim());
  assert.ok(Number.isFinite(Date.parse(reviewed.feedback.reviewedAt)));
  assert.equal(
    getStudentMissionDestination(reviewed.id, 'result').to,
    `/student/missions/${reviewed.id}/submission?view=result`
  );
});

test('missions have no submission deadlines and formerly expired work remains available', () => {
  assert.ok(studentMissions.every(mission => !Object.hasOwn(mission, 'dueDate')));
  const mission = studentMissions.find(item => item.id === 'living-environment');
  const available = getMissionPracticeState(mission, 'student', [], {});
  assert.equal(available.status, 'notStarted');
  assert.equal(available.resumeDestination, 'dataset');
  assert.equal(getMissionListSection(available), 'missions');
  assert.equal(isCompletedMission(available), false);
});
