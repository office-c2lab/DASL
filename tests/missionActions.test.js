import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deleteProfessorMission,
  registerProfessorMission,
} from '../src/pages/professor/missions/missionRegistration.js';

const actor = { role: 'professor', account: 'professor01', name: '교수자' };
const versions = [
  { id: 'v1', version: '1.0' },
  { id: 'v2', version: '2.0' },
];
function sourceData() {
  return registerProfessorMission(
    {
      datasets: [
        {
          id: 'practice',
          purpose: 'practice',
          scope: 'public',
          active: true,
          currentVersionId: 'v1',
          versions,
          missions: [],
        },
        {
          id: 'linkage',
          purpose: 'linkage',
          scope: 'public',
          active: true,
          currentVersionId: 'v1',
          versions,
          missions: [],
        },
      ],
      professorMissions: [],
      auxiliary: { results: [] },
    },
    {
      title: '원본',
      category: '인구·사회',
      description: '소개',
      background: '배경',
      institution: '소속 기관',
      department: '담당 부서',
      role: '분석 담당자',
      visibility: 'public',
      datasetIds: ['practice'],
      linkageDatasetIds: ['linkage'],
      goals: [{ value: '목표' }],
      instructions: [
        {
          title: '안내',
          description: '설명',
          analysisScope: [{ label: '범위', description: '기준' }],
        },
      ],
      deliverables: [{ title: '보고서', description: '결과물' }],
    },
    actor,
    { id: 'original', createdAt: 'original-date' }
  );
}
test('deleting a mission removes only its catalog and dataset relations', () => {
  const source = sourceData();
  source.professorMissions.push({ id: 'other', ownerAccount: 'professor02' });
  source.datasets[0].missions.push({ id: 'other', name: '다른 미션' });
  const snapshot = structuredClone(source);
  const deleted = deleteProfessorMission(source, 'original', actor);
  assert.deepEqual(deleted.professorMissions, [{ id: 'other', ownerAccount: 'professor02' }]);
  assert.deepEqual(deleted.datasets[0].missions, [{ id: 'other', name: '다른 미션' }]);
  assert.deepEqual(deleted.datasets[1].missions, []);
  assert.equal(deleted.auxiliary, source.auxiliary);
  assert.deepEqual(source, snapshot);
  assert.throws(() => deleteProfessorMission(source, 'other', actor), /본인 미션/);
  assert.throws(() => deleteProfessorMission(source, 'missing', actor), /본인 미션/);
});

test('submitted results prevent deletion without removing student work', () => {
  const source = sourceData();
  const withResults = {
    ...source,
    auxiliary: { results: [{ id: 'result', missionId: 'original' }] },
  };
  const snapshot = structuredClone(withResults);
  assert.throws(() => deleteProfessorMission(withResults, 'original', actor), /제출된 실습 결과/);
  assert.deepEqual(withResults, snapshot);
  const submissions = { [JSON.stringify(['student', 'original'])]: [{ id: 'saved-report' }] };
  assert.throws(
    () => deleteProfessorMission(source, 'original', actor, submissions),
    /제출된 실습 결과/
  );
  assert.doesNotThrow(() =>
    deleteProfessorMission(source, 'original', actor, {
      '["student","other"]': [{ id: 'other-report' }],
    })
  );
});
