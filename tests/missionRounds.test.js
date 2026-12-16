import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPracticeRoundState,
  getRoundMissionDefinition,
  getArchivedStudentResults,
  getArchivedRoundWork,
  startNextPracticeRound,
} from '../src/pages/student/missions/rounds/missionRounds.js';
import {
  replaceRestoredMissionWork,
  saveStudentCheckpoint,
} from '../src/pages/student/missions/shared/practiceCheckpoint.js';
import { getSavedPracticeFeedback } from '../src/pages/professor/students/progress/practiceFeedback.js';
import { savePracticeFeedback } from '../src/pages/professor/students/progress/practiceProgress.js';
import {
  getProfessorSubmissionRows,
  getProfessorSubmissionDetail,
} from '../src/pages/professor/students/progress/practiceSubmissions.js';
import { projectReadOnlyPracticeState } from '../src/stores/studentPracticeViewState.js';

const student = {
  id: 'student',
  username: '20260001',
  name: '학생',
  role: 'student',
  status: 'active',
};
const professor = {
  id: 'prof',
  username: 'professor01',
  name: '교수',
  role: 'professor',
  status: 'active',
};
const actor = { role: 'student', account: student.username };
const teacher = { role: 'professor', account: professor.username };
const key = JSON.stringify([student.id, 'mission']);
const otherKey = JSON.stringify(['other', 'mission']);
const mission = {
  id: 'mission',
  title: '미션',
  professor: professor.name,
  ownerAccount: professor.username,
  totalSteps: 6,
};
const submission = {
  id: 'submission1',
  title: '첫 결과',
  submittedAt: '2026-12-15T01:00:00Z',
  report: { interpretation: '제출 내용' },
  savedDashboard: { dashboard: { title: '제출한 차트' } },
};
const options = { expectedNumber: 1, now: '2026-12-16T01:00:00Z', resetId: 'reset2' };
function fixture() {
  const work = {
    missionState: {
      datasetSelections: {
        student: { mission: 'dataset', otherMission: 'keep' },
        other: { mission: 'other-data' },
      },
      qualityIssues: { [JSON.stringify(['student', 'mission', 'dataset'])]: [{ notes: '검토' }] },
    },
    analysisState: { runs: { [key]: [{ id: 'run' }], [otherKey]: [{ id: 'keep' }] } },
    dashboardState: {
      saved: {
        [key]: { dashboard: { title: '작업 차트' } },
        [otherKey]: { dashboard: { title: 'keep' } },
      },
    },
    submissionState: {
      submissions: { [key]: [structuredClone(submission)], [otherKey]: [{ id: 'keep' }] },
    },
  };
  const review = {
    content: '기존 피드백',
    professorAccount: teacher.account,
    submittedAt: submission.submittedAt,
    reviewedAt: '2026-12-15T02:00:00Z',
  };
  const data = {
    users: [
      student,
      professor,
      { id: 'other', username: '20260002', role: 'student', status: 'active' },
      { id: 'otherProf', username: 'professor02', role: 'professor', status: 'active' },
    ],
    professorMissions: [mission],
    studentPracticeSnapshots: {
      [key]: {
        studentId: student.id,
        missionId: mission.id,
        step: 'submission',
        savedAt: submission.submittedAt,
        progress: {
          status: 'submitted',
          completedSteps: 6,
          hasSubmission: true,
          submittedAt: submission.submittedAt,
        },
        work: structuredClone(work),
      },
      [otherKey]: { savedAt: 'keep' },
    },
    practiceReviews: { [key]: review, [otherKey]: { content: 'keep' } },
    practiceReviewDrafts: { [key]: { content: 'draft' }, [otherKey]: { content: 'keep' } },
    auxiliary: { results: [], feedback: [] },
  };
  return { data: structuredClone(data), work };
}

test('starting a new round archives immutable submitted content, preserves feedback and isolates the working stores', () => {
  const { data, work } = fixture();
  const before = structuredClone(data);
  const saved = startNextPracticeRound(data, actor, mission.id, work, options);
  const round = getPracticeRoundState(saved, student.id, mission.id);
  assert.equal(round.currentNumber, 2);
  assert.equal(round.history.length, 1);
  assert.deepEqual(round.history[0].submission, submission);
  assert.equal(round.history[0].work.missionState.datasetSelections.student.mission, 'dataset');
  assert.equal(round.history[0].work.missionState.datasetSelections.other, undefined);
  assert.equal(round.history[0].review.content, '기존 피드백');
  assert.equal(saved.practiceReviews[key], undefined);
  assert.equal(saved.practiceReviewDrafts[key], undefined);
  assert.equal(
    saved.practiceReviewDrafts[JSON.stringify([student.id, mission.id, 1])].content,
    'draft'
  );
  assert.equal(saved.practiceReviews[otherKey].content, 'keep');
  assert.equal(saved.studentPracticeSnapshots[otherKey].savedAt, 'keep');
  for (const [name, state] of Object.entries(work)) {
    const reset = replaceRestoredMissionWork(
      state,
      saved.studentPracticeSnapshots[key].work[name],
      student.id,
      mission.id
    );
    if (name === 'missionState') {
      assert.equal(reset.datasetSelections.student.mission, undefined);
      assert.equal(reset.datasetSelections.student.otherMission, 'keep');
      assert.equal(reset.datasetSelections.other.mission, 'other-data');
    } else {
      const field = {
        analysisState: 'runs',
        dashboardState: 'saved',
        submissionState: 'submissions',
      }[name];
      assert.equal(reset[field][key], undefined);
      assert.deepEqual(reset[field][otherKey], state[field][otherKey]);
    }
  }
  work.submissionState.submissions[key][0].report.interpretation = 'later change';
  assert.equal(round.history[0].submission.report.interpretation, '제출 내용');
  assert.deepEqual(data, before);
  assert.equal(saved.studentPracticeSnapshots[key].progress.status, 'notStarted');
  assert.equal(saved.practiceWorkResets[key], 'reset2');
});

test('unfinished work, unsent edits, stale round numbers and invalid accounts cannot start another round', () => {
  const { data, work } = fixture();
  const empty = { ...data, studentPracticeSnapshots: {} };
  assert.throws(() => startNextPracticeRound(empty, actor, mission.id, {}, options), /제출한 후/);
  const editing = structuredClone(work);
  editing.submissionState.edits = { [key]: { report: {} } };
  assert.throws(() => startNextPracticeRound(data, actor, mission.id, editing, options), /수정 중/);
  data.studentPracticeSnapshots[key].work.submissionState.revisions = { [key]: { report: {} } };
  assert.throws(() => startNextPracticeRound(data, actor, mission.id, {}, options), /수정 중/);
  assert.throws(
    () => startNextPracticeRound(data, actor, mission.id, work, { ...options, expectedNumber: 9 }),
    /회차가 변경/
  );
  assert.throws(
    () => startNextPracticeRound(data, teacher, mission.id, work, options),
    /학생 로그인/
  );
  assert.throws(
    () => startNextPracticeRound(data, { ...actor, account: 'missing' }, mission.id, work, options),
    /학생 로그인/
  );
  assert.throws(
    () => startNextPracticeRound(data, actor, 'missing', work, options),
    /미션을 찾을 수 없습니다/
  );
  data.users[0].status = 'inactive';
  assert.throws(
    () => startNextPracticeRound(data, actor, mission.id, work, options),
    /학생 로그인/
  );
});

test('successive rounds preserve history and reopen seeded completed missions from zero progress', () => {
  const { data, work } = fixture();
  const second = startNextPracticeRound(data, actor, mission.id, work, options);
  assert.throws(
    () => startNextPracticeRound(second, actor, mission.id, {}, { ...options, expectedNumber: 2 }),
    /제출한 후/
  );
  const submission2 = { ...submission, id: 'submission2', submittedAt: '2026-12-16T03:00:00Z' };
  const work2 = { submissionState: { submissions: { [key]: [submission2] } } };
  const third = startNextPracticeRound(second, actor, mission.id, work2, {
    ...options,
    expectedNumber: 2,
    resetId: 'reset3',
  });
  assert.deepEqual(
    third.studentPracticeRounds[key].history.map(item => item.number),
    [2, 1]
  );
  assert.deepEqual(third.studentPracticeRounds[key].history[1].submission, submission);
  const definition = getRoundMissionDefinition(
    {
      ...mission,
      status: 'reviewed',
      completedSteps: 6,
      submittedAt: 'old',
      feedback: { content: 'old' },
    },
    null,
    third.studentPracticeRounds[key]
  );
  assert.equal(definition.status, 'notStarted');
  assert.equal(definition.completedSteps, 0);
  assert.equal(definition.submittedAt, undefined);
  assert.equal(definition.feedback, undefined);
});

test('previous rounds remain visible to their student and can be reviewed by the mission owner without changing submitted artifacts', () => {
  const { data, work } = fixture();
  const next = startNextPracticeRound(data, actor, mission.id, work, options);
  assert.equal(getArchivedStudentResults(next, student.id).length, 1);
  assert.deepEqual(getArchivedStudentResults(next, 'other'), []);
  assert.equal(getProfessorSubmissionRows(next, teacher).length, 1);
  const detail = getProfessorSubmissionDetail(next, teacher, student.id, mission.id, {
    roundNumber: 1,
  });
  assert.deepEqual(detail.submission, submission);
  assert.equal(detail.row.roundNumber, 1);
  assert.equal(
    getProfessorSubmissionDetail(next, teacher, student.id, mission.id, { roundNumber: 2 }),
    null
  );
  const reviewed = savePracticeFeedback(next, teacher, student.id, mission.id, '수정한 피드백', {
    submittedAt: submission.submittedAt,
    reviewedAt: '2026-12-16T04:00:00Z',
  });
  assert.equal(
    getSavedPracticeFeedback(reviewed, student.id, mission.id, submission.submittedAt).content,
    '수정한 피드백'
  );
  assert.deepEqual(reviewed.studentPracticeRounds[key].history[0].submission, submission);
  assert.equal(reviewed.practiceReviews[key], undefined);
  assert.deepEqual(
    getProfessorSubmissionRows(reviewed, { role: 'professor', account: 'professor02' }),
    []
  );
  assert.throws(
    () =>
      savePracticeFeedback(
        next,
        { role: 'professor', account: 'professor02' },
        student.id,
        mission.id,
        '권한 없음',
        { submittedAt: submission.submittedAt }
      ),
    /검토 권한/
  );
});

test('the removed rounds page cannot overwrite the last saved practice step', () => {
  const { data, work } = fixture();
  const before = structuredClone(data);
  assert.throws(
    () =>
      saveStudentCheckpoint(
        data,
        actor,
        mission.id,
        'rounds',
        work,
        { status: 'submitted', completedSteps: 6, submittedAt: submission.submittedAt },
        'now'
      ),
    /저장할 실습 단계/
  );
  assert.deepEqual(data, before);
  assert.equal(data.studentPracticeSnapshots[key].step, 'submission');
});

test('read-only round projections show historical work and block actions without altering the active round', () => {
  const { data, work } = fixture();
  const archived = startNextPracticeRound(data, actor, mission.id, work, options)
    .studentPracticeRounds[key].history[0];
  const snapshot = getArchivedRoundWork(archived, student.id, mission.id);
  let writes = 0;
  const live = {
    drafts: {
      [key]: { interpretation: 'current round draft' },
      [otherKey]: { interpretation: 'other student' },
    },
    submissions: {},
    updateDraft: () => {
      writes += 1;
    },
    submit: () => {
      writes += 1;
    },
  };
  const projected = projectReadOnlyPracticeState(
    live,
    snapshot.submissionState,
    student.id,
    mission.id
  );
  assert.equal(projected.submissions[key][0].report.interpretation, '제출 내용');
  assert.equal(projected.drafts[key], undefined);
  assert.equal(projected.drafts[otherKey].interpretation, 'other student');
  assert.equal(projected.updateDraft(key, { interpretation: 'blocked' }), false);
  assert.equal(projected.submit(key), false);
  assert.equal(writes, 0);
  projected.submissions[key][0].report.interpretation = 'view-local change';
  assert.equal(archived.submission.report.interpretation, '제출 내용');
  assert.equal(snapshot.submissionState.submissions[key][0].report.interpretation, '제출 내용');
  assert.equal(live.drafts[key].interpretation, 'current round draft');
  assert.equal(live.submissions[key], undefined);
});

test('legacy rounds remain readable without borrowing active-round work', () => {
  const legacy = {
    submission: {
      ...structuredClone(submission),
      artifacts: { dataset: { id: 'old-dataset', name: '기존 데이터' } },
    },
  };
  const snapshot = getArchivedRoundWork(legacy, student.id, mission.id);
  assert.equal(snapshot.missionState.datasetSelections.student.mission, 'old-dataset');
  assert.deepEqual(snapshot.analysisState.runs, {});
  assert.deepEqual(snapshot.submissionState.submissions[key][0], legacy.submission);
});
