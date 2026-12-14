import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProfessorDashboardData,
  formatDashboardSubmittedAt,
} from '../src/pages/professor/home/professorDashboardData.js';

const actor = { role: 'professor', account: 'professor01' };
const student = id => ({ id, role: 'student', createdByUserId: 'professor-1' });
const data = {
  users: [
    { id: 'professor-1', username: actor.account, role: 'professor', status: 'active' },
    ...['one', 'two', 'three', 'unassigned'].map(student),
    { id: 'other-student', role: 'student' },
  ],
  professorMissions: [
    { id: 'mission-1', title: '첫 미션', ownerAccount: actor.account, visibility: 'public' },
    { id: 'mission-2', title: '둘째 미션', ownerAccount: actor.account, visibility: 'private' },
    { id: 'draft', ownerAccount: actor.account, visibility: 'draft' },
    { id: 'other', ownerAccount: 'professor02', visibility: 'public' },
  ],
};
const row = (studentId, missionId, status, percent, submittedAt) => ({
  id: `${studentId}:${missionId}`,
  student: student(studentId),
  mission: { id: missionId },
  status,
  percent,
  submittedAt,
});

test('dashboard charts count assignments and combine reviewed submissions without duplication', () => {
  const rows = [
    row('one', 'mission-1', 'submitted', 100, '2026-12-14T02:00:00Z'),
    row('one', 'mission-2', 'reviewed', 100, '2026-12-13T02:00:00Z'),
    row('two', 'mission-1', 'submitted', 100, '2026-12-14T03:00:00Z'),
    row('two', 'mission-2', 'notStarted', 0),
    row('three', 'mission-1', 'notStarted', 0),
    row('other-student', 'other', 'submitted', 100),
    row('one', 'draft', 'submitted', 100),
  ];
  const original = structuredClone(rows);
  const result = getProfessorDashboardData(data, actor, rows);
  assert.equal(result.studentCount, 4);
  assert.equal(result.missionCount, 2);
  assert.equal(result.submissionCount, 3);
  assert.equal(result.pendingCount, 2);
  assert.deepEqual(result.practiceStatus, { submitted: 3, inProgress: 0, notStarted: 2 });
  assert.equal(result.practiceCount, 5);
  assert.equal(result.submissionRate, 60);
  assert.equal(result.averageProgress, 60);
  assert.equal(result.reviewedCount, 1);
  assert.equal(result.startedMissionCount, 2);
  assert.equal(result.notStartedMissionCount, 0);
  assert.deepEqual(
    result.missions.map(mission => [mission.submitted, mission.inProgress, mission.notStarted]),
    [
      [2, 0, 1],
      [1, 0, 1],
    ]
  );
  assert.deepEqual(
    result.missions.map(mission => mission.percent),
    [67, 50]
  );
  assert.deepEqual(
    result.recentSubmissions.map(item => item.id),
    ['two:mission-1', 'one:mission-1', 'one:mission-2']
  );
  assert.deepEqual(rows, original);
});

test('unassigned missions and empty submissions have zero progress', () => {
  const result = getProfessorDashboardData(data, actor, []);
  assert.ok(result.missions.every(mission => mission.percent === 0 && mission.assignedCount === 0));
  assert.deepEqual(result.recentSubmissions, []);
  assert.equal(result.practiceCount, 0);
  assert.equal(result.submissionRate, 0);
  assert.equal(result.averageProgress, 0);
  assert.equal(result.notStartedMissionCount, 2);
});

test('an inactive or unrelated account cannot receive professor dashboard data', () => {
  for (const denied of [
    { role: 'student', account: actor.account },
    { ...actor, account: 'unknown' },
  ]) {
    const result = getProfessorDashboardData(data, denied, []);
    assert.equal(result.studentCount, 0);
    assert.equal(result.missionCount, 0);
  }
});

test('dataset totals respect ownership and count mission use once across missions', () => {
  const file = { currentVersionId: 'file', versions: [{ id: 'file' }] };
  const source = {
    ...data,
    datasets: [
      { id: 'shared', scope: 'public', active: true, ...file },
      { id: 'owned', ownerRole: 'professor', ownerAccount: actor.account, active: true, ...file },
      { id: 'inactive', scope: 'public', active: false, ...file },
      { id: 'missing-file', scope: 'public', active: true, versions: [] },
      { id: 'hidden', ownerRole: 'professor', ownerAccount: 'professor02', active: true, ...file },
    ],
    professorMissions: data.professorMissions.map(mission => ({
      ...mission,
      datasetIds: mission.id === 'draft' ? ['inactive'] : ['shared', 'owned', 'hidden'],
    })),
  };
  const result = getProfessorDashboardData(source, actor, [
    row('one', 'mission-1', 'inProgress', 50),
  ]);
  assert.equal(result.datasetCount, 4);
  assert.equal(result.availableDatasetCount, 2);
  assert.equal(result.usedDatasetCount, 2);
  assert.equal(result.unusedDatasetCount, 2);
  assert.equal(result.practiceStatus.inProgress, 1);
  assert.equal(result.startedMissionCount, 1);
  assert.equal(result.notStartedMissionCount, 1);
  assert.equal(result.averageProgress, 50);
  const denied = getProfessorDashboardData(source, { ...actor, account: 'unknown' }, []);
  assert.equal(denied.datasetCount, 0);
});

test('submission times use Korean local time and handle missing or invalid values', () => {
  assert.equal(formatDashboardSubmittedAt('2026-12-14T02:20:00Z'), '12.14 11:20');
  assert.equal(formatDashboardSubmittedAt('2026-12-14T16:00:00Z'), '12.15 01:00');
  assert.equal(formatDashboardSubmittedAt(undefined), '—');
  assert.equal(formatDashboardSubmittedAt('invalid'), '—');
});
