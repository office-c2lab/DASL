import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStudentMissionList,
  hasStudentMissionSubmissionHistory,
} from '../src/pages/student/missions/list/studentMissionList.js';

const mission = { id: 'mission-1', status: 'notStarted' };

test('filters separate untried, active, and previously completed missions', () => {
  const unstarted = { ...mission, id: 'unstarted' };
  const working = { ...mission, id: 'working', status: 'inProgress' };
  const restarted = { ...mission, id: 'restarted', hasSubmissionHistory: true };
  const retrying = { ...working, id: 'retrying', hasSubmissionHistory: true };
  const submitted = { ...mission, id: 'submitted', status: 'submitted' };
  const missions = [unstarted, working, restarted, retrying, submitted];
  assert.deepEqual(getStudentMissionList(missions, { status: 'unstarted' }), [unstarted]);
  assert.deepEqual(getStudentMissionList(missions, { status: 'working' }), [working]);
  assert.deepEqual(getStudentMissionList(missions, { status: 'experienced' }), [
    restarted,
    retrying,
    submitted,
  ]);
  assert.deepEqual(getStudentMissionList(missions), missions);
});

test('unsubmitted missions have no submission history even after starting work', () => {
  assert.equal(hasStudentMissionSubmissionHistory(mission), false);
  assert.equal(hasStudentMissionSubmissionHistory({ ...mission, status: 'inProgress' }), false);
});

test('current submissions and completed mission states indicate submission history', () => {
  assert.equal(
    hasStudentMissionSubmissionHistory(mission, { submissions: [{ id: 'submission-1' }] }),
    true
  );
  for (const status of ['submitted', 'reviewed']) {
    assert.equal(hasStudentMissionSubmissionHistory({ ...mission, status }), true);
  }
});

test('starting a new round preserves submission history from archived rounds', () => {
  assert.equal(hasStudentMissionSubmissionHistory(mission, { history: [{ number: 1 }] }), true);
});

test('restored checkpoints recognize submissions belonging to the current student and mission', () => {
  const checkpoint = {
    work: {
      submissionState: {
        submissions: { [JSON.stringify(['student-1', mission.id])]: [{ id: 'saved' }] },
      },
    },
  };
  assert.equal(
    hasStudentMissionSubmissionHistory(mission, { studentId: 'student-1', checkpoint }),
    true
  );
  assert.equal(
    hasStudentMissionSubmissionHistory(mission, { studentId: 'student-2', checkpoint }),
    false
  );
  assert.equal(
    hasStudentMissionSubmissionHistory(mission, {
      checkpoint: { progress: { status: 'submitted', hasSubmission: true } },
    }),
    true
  );
});
