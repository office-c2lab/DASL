import test from 'node:test';
import assert from 'node:assert/strict';
import { getProfessorMissionDetail } from '../src/pages/professor/missions/missionDetailData.js';
import { missionDeliverables } from '../src/pages/student/missions/shared/missionDeliverables.js';
import { managementMissions } from '../src/pages/professor/missions/missionManagementData.js';

const actor = { role: 'professor', account: 'professor01' };
const dataset = {
  id: 'population',
  name: '인구 데이터',
  scope: 'public',
  active: true,
  currentVersionId: 'v2',
  versions: [
    { id: 'v1', version: '1.0' },
    { id: 'v2', version: '2.0' },
  ],
};
const overview = {
  background: '직접 작성한 배경',
  institution: '기관',
  department: '부서',
  role: '역할',
  goals: ['직접 작성한 목표'],
  instructions: [{ title: '안내', description: '안내 내용' }],
  deliverables: [{ title: '결과물', description: '결과물 설명' }],
};
const mission = {
  id: 'registered',
  ownerAccount: actor.account,
  title: '등록 미션',
  description: '직접 작성한 소개',
  visibility: 'private',
  datasetIds: [dataset.id],
  datasetVersions: { [dataset.id]: 'v1' },
  overview,
};

test('mission detail displays registered content and the assigned version without changing it', () => {
  const original = structuredClone(mission);
  const detail = getProfessorMissionDetail([mission], mission.id, [dataset], actor);
  assert.deepEqual(detail.overview, { ...overview, deliverables: missionDeliverables });
  assert.equal(detail.description, mission.description);
  assert.equal(detail.datasets.length, 1);
  assert.equal(detail.datasets[0].version.id, 'v1');
  assert.deepEqual(mission, original);
});

test('mission detail denies direct access to other owners even for public missions', () => {
  const publicMission = { ...mission, visibility: 'public' };
  assert.equal(
    getProfessorMissionDetail([publicMission], mission.id, [dataset], {
      role: 'professor',
      account: 'professor02',
    }),
    null
  );
  assert.equal(
    getProfessorMissionDetail([mission], mission.id, [dataset], { role: 'professor', account: '' }),
    null
  );
  assert.equal(
    getProfessorMissionDetail([mission], mission.id, [dataset], { ...actor, role: 'student' }),
    null
  );
  assert.equal(getProfessorMissionDetail([mission], 'missing', [dataset], actor), null);
});

test('mission detail does not expose inaccessible datasets or silently replace a missing assigned version', () => {
  const restricted = {
    ...dataset,
    scope: 'professor',
    ownerRole: 'professor',
    ownerAccount: 'professor02',
  };
  assert.deepEqual(getProfessorMissionDetail([mission], mission.id, [restricted], actor).datasets, [
    { id: dataset.id, purpose: 'practice', unavailable: true },
  ]);
  assert.deepEqual(getProfessorMissionDetail([mission], mission.id, [], actor).datasets, [
    { id: dataset.id, purpose: 'practice', unavailable: true },
  ]);
  const newerOnly = { ...dataset, versions: [dataset.versions[1]] };
  assert.equal(
    getProfessorMissionDetail([mission], mission.id, [newerOnly], actor).datasets[0].version,
    undefined
  );
});

test('existing example missions resolve their student overview and prepared datasets', () => {
  const detail = getProfessorMissionDetail(
    managementMissions,
    'chuncheon-population',
    [dataset],
    actor
  );
  assert.ok(detail.description);
  assert.ok(detail.overview.background);
  assert.ok(detail.overview.goals.length);
  assert.ok(detail.overview.instructions.length);
  assert.ok(detail.overview.deliverables.length);
  assert.equal(detail.datasets[0].dataset.id, dataset.id);
  assert.ok(detail.datasets.some(item => item.reference));
  assert.equal(detail.datasets[0].purpose, 'practice');
  assert.ok(
    detail.datasets.filter(item => item.reference).every(item => item.purpose === 'linkage')
  );
});

test('registered linkage datasets keep their assigned version and remain separate from practice data', () => {
  const linkage = { ...dataset, id: 'linkage', name: '연계 데이터' };
  const withLinkage = {
    ...mission,
    linkageDatasetIds: ['linkage'],
    datasetVersions: { ...mission.datasetVersions, linkage: 'v1' },
  };
  const detail = getProfessorMissionDetail([withLinkage], mission.id, [dataset, linkage], actor);
  assert.equal(detail.datasets.length, 2);
  assert.equal(detail.datasets[0].purpose, 'practice');
  assert.equal(detail.datasets[1].purpose, 'linkage');
  assert.equal(detail.datasets[1].version.id, 'v1');
  assert.equal(detail.datasets[1].reference, undefined);
  const missing = getProfessorMissionDetail([withLinkage], mission.id, [dataset], actor);
  assert.deepEqual(missing.datasets[1], { id: 'linkage', purpose: 'linkage', unavailable: true });
});
