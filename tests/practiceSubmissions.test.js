import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProfessorSubmissionRows,
  filterProfessorSubmissionRows,
  getProfessorSubmissionDetail,
  getSubmissionReviewStatus,
  getProfessorSubmissionMissions,
} from '../src/pages/professor/students/progress/practiceSubmissions.js';
import {
  getProfessorSubmissionStudentsPath,
  getProfessorPracticePath,
} from '../src/routes/professorPracticeNavigation.js';
import { savePracticeFeedback } from '../src/pages/professor/students/progress/practiceProgress.js';

const actor = { role: 'professor', account: 'professor01' };
const key = JSON.stringify(['student', 'mission']);
const submittedAt = '2026-12-15T00:30:00Z';
function fixture() {
  const submitted = {
    id: 'submission',
    submittedAt,
    title: '제출 제목',
    report: { interpretation: '제출 당시 해석', implications: '제출 당시 시사점' },
    savedDashboard: { dashboard: { title: '저장 대시보드', widgets: [] }, runs: [] },
    artifacts: { schemaVersion: 2, dataset: { id: 'dataset' } },
  };
  return {
    users: [
      { id: 'professor', username: actor.account, role: 'professor', status: 'active' },
      { id: 'student', username: 'student01', name: '김민준', role: 'student' },
      { id: 'waiting', username: 'student02', name: '미제출', role: 'student' },
    ],
    professorMissions: [{ id: 'mission', ownerAccount: actor.account, title: '인구 분석' }],
    professorMissionAssignments: [
      { professorId: 'professor', studentId: 'student', missionId: 'mission' },
      { professorId: 'professor', studentId: 'waiting', missionId: 'mission' },
    ],
    studentPracticeSnapshots: {
      [key]: {
        studentId: 'student',
        missionId: 'mission',
        progress: { status: 'submitted', submittedAt, hasSubmission: true },
        work: {
          submissionState: {
            submissions: { [key]: [submitted] },
            drafts: { [key]: { interpretation: '현재 초안' } },
          },
          dashboardState: { saved: { [key]: { dashboard: { title: '현재 대시보드' } } } },
        },
      },
    },
    auxiliary: { results: [], feedback: [] },
  };
}

test('mission selection counts distinct submitted students and retains individual round records', () => {
  const data = fixture();
  data.professorMissions.push(
    { id: 'empty', title: '제출 전 미션', ownerAccount: actor.account },
    { id: 'private', title: '다른 교수 미션', ownerAccount: 'professor02' }
  );
  data.studentPracticeRounds = {
    [key]: {
      currentNumber: 2,
      history: [{ number: 1, submittedAt: '2026-12-01T00:00:00Z', submission: { id: 'old' } }],
    },
  };
  const before = structuredClone(data);
  const rows = getProfessorSubmissionRows(data, actor);
  const missions = getProfessorSubmissionMissions(data, actor, rows);
  assert.deepEqual(
    missions.map(mission => mission.id),
    ['mission', 'empty']
  );
  assert.equal(missions[0].studentCount, 1);
  assert.equal(missions[0].submissionCount, 2);
  assert.equal(missions[1].studentCount, 0);
  assert.equal(missions[1].submissionCount, 0);
  assert.deepEqual(
    rows.map(row => row.roundNumber),
    [2, 1]
  );
  assert.equal(filterProfessorSubmissionRows(rows, { missionId: 'empty' }).length, 0);
  assert.deepEqual(getProfessorSubmissionMissions(data, { ...actor, role: 'student' }, rows), []);
  assert.deepEqual(
    getProfessorSubmissionMissions(data, { ...actor, account: 'unknown' }, rows),
    []
  );
  assert.deepEqual(data, before);
});

test('feedback navigation selects a mission before the submitted student and preserves existing detail links', () => {
  assert.equal(
    getProfessorSubmissionStudentsPath('mission id'),
    '/professor/students/progress/missions/mission%20id'
  );
  assert.equal(
    getProfessorPracticePath('student id', 'mission id'),
    '/professor/students/progress/student%20id/mission%20id'
  );
});

test('submission list includes only assigned submitted work and filters review, mission and student together', () => {
  const data = fixture();
  const rows = getProfessorSubmissionRows(data, actor);
  assert.equal(rows.length, 1);
  assert.equal(getSubmissionReviewStatus(rows[0]), 'pending');
  assert.equal(
    filterProfessorSubmissionRows(rows, {
      reviewStatus: 'pending',
      missionId: 'mission',
      query: ' 김민준 ',
    }).length,
    1
  );
  assert.equal(filterProfessorSubmissionRows(rows, { reviewStatus: 'reviewed' }).length, 0);
  assert.equal(filterProfessorSubmissionRows(rows, { missionId: 'other' }).length, 0);
  const saved = savePracticeFeedback(data, actor, 'student', 'mission', '검토 완료 의견', {
    submittedAt,
    reviewedAt: '2026-12-15T01:00:00Z',
  });
  assert.equal(getSubmissionReviewStatus(getProfessorSubmissionRows(saved, actor)[0]), 'reviewed');
  assert.equal(
    filterProfessorSubmissionRows(getProfessorSubmissionRows(saved, actor), {
      reviewStatus: 'reviewed',
    }).length,
    1
  );
});

test('submitted detail uses the frozen report and dashboard without reading current drafts or mutating work', () => {
  const data = fixture();
  const before = structuredClone(data);
  const detail = getProfessorSubmissionDetail(data, actor, 'student', 'mission');
  assert.equal(detail.submission.report.interpretation, '제출 당시 해석');
  assert.equal(detail.submission.savedDashboard.dashboard.title, '저장 대시보드');
  assert.deepEqual(data, before);
  assert.equal(getProfessorSubmissionDetail(data, actor, 'waiting', 'mission'), null);
  for (const invalid of [
    { ...actor, account: 'professor02' },
    { ...actor, role: 'student' },
    { ...actor, role: 'admin' },
  ]) {
    assert.deepEqual(getProfessorSubmissionRows(data, invalid), []);
    assert.equal(getProfessorSubmissionDetail(data, invalid, 'student', 'mission'), null);
  }
});

test('new live submissions replace older checkpoints and require fresh feedback', () => {
  const original = fixture();
  const reviewed = savePracticeFeedback(original, actor, 'student', 'mission', '이전 제출 의견', {
    submittedAt,
    reviewedAt: '2026-12-15T01:00:00Z',
  });
  const newerAt = '2026-12-15T02:00:00Z';
  const submissionState = {
    submissions: {
      [key]: [{ id: 'new', submittedAt: newerAt, report: { interpretation: '재제출 해석' } }],
    },
  };
  const before = structuredClone(reviewed);
  const detail = getProfessorSubmissionDetail(
    reviewed,
    actor,
    'student',
    'mission',
    submissionState
  );
  assert.equal(detail.submission.id, 'new');
  assert.equal(detail.row.submittedAt, newerAt);
  assert.equal(detail.row.feedback, undefined);
  assert.equal(getSubmissionReviewStatus(detail.row), 'pending');
  assert.equal(detail.submission.artifacts, undefined);
  const getLiveProgress = () => ({
    status: 'submitted',
    hasSubmission: true,
    submittedAt: newerAt,
  });
  assert.throws(
    () =>
      savePracticeFeedback(reviewed, actor, 'student', 'mission', '이전 제출에 저장 시도', {
        submittedAt,
        getLiveProgress,
      }),
    /변경/
  );
  const saved = savePracticeFeedback(reviewed, actor, 'student', 'mission', '새 의견', {
    submittedAt: newerAt,
    getLiveProgress,
  });
  assert.equal(saved.practiceReviews[key].submittedAt, newerAt);
  assert.deepEqual(reviewed, before);
});

test('legacy results keep their recorded report and never replace unavailable artifacts with current work', () => {
  const data = fixture();
  delete data.studentPracticeSnapshots[key];
  data.auxiliary.results = [
    {
      id: 'legacy',
      studentId: 'student',
      missionId: 'mission',
      submittedAt,
      report: '과거 보고서',
    },
  ];
  const detail = getProfessorSubmissionDetail(data, actor, 'student', 'mission');
  assert.equal(detail.submission, null);
  assert.equal(detail.legacyResult.report, '과거 보고서');
  assert.equal(getProfessorSubmissionRows(data, actor).length, 1);
});

test('opening detail does not register pending feedback and stale feedback is excluded from review status', () => {
  const data = fixture();
  data.practiceReviewDrafts = {
    [key]: { content: '작성 중', professorAccount: actor.account, submittedAt },
  };
  data.practiceReviews = {
    [key]: {
      content: '다른 제출 의견',
      professorAccount: actor.account,
      submittedAt: '2026-12-14T00:00:00Z',
    },
  };
  const before = structuredClone(data);
  const detail = getProfessorSubmissionDetail(data, actor, 'student', 'mission');
  assert.equal(getSubmissionReviewStatus(detail.row), 'pending');
  assert.deepEqual(data, before);
});
