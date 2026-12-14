import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProfessorPracticeRows,
  savePracticeFeedback,
} from '../src/pages/professor/students/progress/practiceProgress.js';
import { getSavedPracticeFeedback } from '../src/pages/professor/students/progress/practiceFeedback.js';

const actor = { role: 'professor', account: 'professor01' };
const key = JSON.stringify(['student', 'mission']);
const submittedAt = '2026-12-14T01:00:00Z';
const options = { submittedAt, reviewedAt: '2026-12-14T02:00:00Z' };
function fixture() {
  return {
    users: [
      { id: 'professor', username: actor.account, role: 'professor', status: 'active' },
      { id: 'student', username: 'student01', role: 'student', name: '김학생' },
    ],
    professorMissions: [{ id: 'mission', ownerAccount: actor.account }],
    professorMissionAssignments: [
      { professorId: 'professor', studentId: 'student', missionId: 'mission' },
    ],
    studentPracticeSnapshots: {
      [key]: { progress: { status: 'submitted', hasSubmission: true, submittedAt } },
    },
    auxiliary: { results: [], feedback: [] },
  };
}

test('saving and editing feedback persists a review separately from drafts and student work', () => {
  const original = fixture();
  original.practiceReviewDrafts = { [key]: { content: '작성 중' } };
  const saved = savePracticeFeedback(
    original,
    actor,
    'student',
    'mission',
    '  검토 의견  ',
    options
  );
  assert.equal(original.practiceReviews, undefined);
  assert.equal(saved.studentPracticeSnapshots, original.studentPracticeSnapshots);
  assert.equal(saved.practiceReviewDrafts[key], undefined);
  const row = getProfessorPracticeRows(saved, actor)[0];
  assert.equal(row.status, 'reviewed');
  assert.equal(row.feedback, '검토 의견');
  assert.equal(row.reviewedAt, options.reviewedAt);
  assert.equal(
    getSavedPracticeFeedback(saved, 'student', 'mission', submittedAt).content,
    row.feedback
  );
  const edited = savePracticeFeedback(saved, actor, 'student', 'mission', '수정한 의견', options);
  assert.equal(getProfessorPracticeRows(edited, actor)[0].feedback, '수정한 의견');
  assert.equal(getProfessorPracticeRows(saved, actor)[0].feedback, '검토 의견');
});

test('blank feedback, missing submissions, and unauthorized reviewers are rejected', () => {
  const data = fixture();
  assert.throws(
    () => savePracticeFeedback(data, actor, 'student', 'mission', '  ', options),
    /입력/
  );
  for (const invalidActor of [
    { role: 'student', account: 'student01' },
    { role: 'admin', account: 'admin01' },
    { role: 'professor', account: 'professor02' },
  ])
    assert.throws(() =>
      savePracticeFeedback(data, invalidActor, 'student', 'mission', '의견', options)
    );
  delete data.studentPracticeSnapshots[key];
  assert.throws(
    () => savePracticeFeedback(data, actor, 'student', 'mission', '의견', options),
    /제출/
  );
});

test('resubmission requires a new review and rejects a save against the old submission', () => {
  const saved = savePracticeFeedback(fixture(), actor, 'student', 'mission', '이전 의견', options);
  const newer = {
    ...saved,
    studentPracticeSnapshots: {
      [key]: { progress: { status: 'submitted', submittedAt: '2026-12-14T03:00:00Z' } },
    },
  };
  assert.equal(getProfessorPracticeRows(newer, actor)[0].status, 'submitted');
  assert.equal(getProfessorPracticeRows(newer, actor)[0].feedback, undefined);
  assert.equal(getSavedPracticeFeedback(newer, 'student', 'mission', '2026-12-14T03:00:00Z'), null);
  assert.throws(
    () => savePracticeFeedback(newer, actor, 'student', 'mission', '의견', options),
    /변경/
  );
});

test('live submissions and legacy result submissions can both be reviewed', () => {
  const data = fixture();
  delete data.studentPracticeSnapshots[key];
  const getLiveProgress = () => ({ status: 'submitted', hasSubmission: true, submittedAt });
  const live = savePracticeFeedback(data, actor, 'student', 'mission', '실시간 검토', {
    ...options,
    getLiveProgress,
  });
  assert.equal(getProfessorPracticeRows(live, actor, getLiveProgress)[0].status, 'reviewed');
  data.auxiliary.results.push({
    id: 'result',
    studentId: 'student',
    missionId: 'mission',
    submittedAt,
  });
  const legacy = savePracticeFeedback(data, actor, 'student', 'mission', '제출 검토', options);
  assert.equal(getProfessorPracticeRows(legacy, actor)[0].feedback, '제출 검토');
});
