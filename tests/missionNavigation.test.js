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
import { getMissionPracticeState } from '../src/pages/student/missions/shared/missionProgress.js';

test('seven mission steps have distinct preprocessing and linkage destinations and consistent labels', () => {
  assert.deepEqual(missionSteps, [
    '데이터 프로파일링',
    '보안 및 거버넌스 판단',
    '데이터 전처리',
    '데이터 연계',
    '데이터 분석',
    '시각화 및 대시보드',
    '결과 작성 및 제출',
  ]);
  assert.deepEqual(studentMissionStepDestinations, [
    'profiling',
    'governance',
    'preprocessing',
    'linkage',
    'analysis',
    'visualization',
    'submission',
  ]);
  studentMissionStepDestinations.forEach((destination, index) => {
    const item = getStudentMissionDestination('test mission', destination);
    assert.equal(item.label, missionSteps[index]);
    assert.equal(item.to, `/student/missions/test%20mission/${destination}`);
    assert.equal(isWideMissionPage(item.to), destination !== 'linkage');
  });
  assert.equal(
    studentMissions.every(mission => mission.totalSteps === 7),
    true
  );
});

test('submitted and reviewed mission summaries retain all seven completed steps', () => {
  for (const mission of studentMissions.filter(item =>
    ['submitted', 'reviewed'].includes(item.status)
  )) {
    assert.equal(mission.completedSteps, 7);
    assert.equal(getMissionPracticeState(mission, 'student', [], {}).completedSteps, 7);
  }
});

test('linkage selection uses the dataset selection layout while linkage settings use the wide layout', () => {
  assert.equal(isWideMissionPage('/student/missions/public-facilities/dataset'), false);
  assert.equal(isWideMissionPage('/student/missions/public-facilities/linkage'), false);
  const settings = getStudentMissionDestination('public-facilities', 'linkageSettings');
  assert.equal(settings.to, '/student/missions/public-facilities/linkage/settings');
  assert.equal(settings.label, '연계 설정');
  assert.equal(isWideMissionPage(settings.to), true);
});
