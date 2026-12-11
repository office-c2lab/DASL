import test from 'node:test';
import assert from 'node:assert/strict';
import { createMissionCopyDraft } from '../src/pages/professor/missions/missionFormData.js';
import { getProfessorMissionDetail } from '../src/pages/professor/missions/missionDetailData.js';
import {
  deleteProfessorMission,
  registerProfessorMission,
} from '../src/pages/professor/missions/missionRegistration.js';
import { managementMissions } from '../src/pages/professor/missions/missionManagementData.js';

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
const detail = data =>
  getProfessorMissionDetail(data.professorMissions, 'original', data.datasets, actor);

test('copy preparation is private, independent and does not persist a mission', () => {
  const source = sourceData();
  const snapshot = structuredClone(source);
  const draft = createMissionCopyDraft(detail(source));
  assert.equal(draft.title, '원본 (복사본)');
  assert.equal(draft.visibility, 'private');
  draft.instructions[0].analysisScope[0].description = '독립된 변경';
  draft.datasetIds.push('other');
  assert.deepEqual(source, snapshot);
});

test('registered copies get new identity while preserving original content and assigned versions', () => {
  const source = sourceData();
  source.datasets = source.datasets.map(dataset => ({ ...dataset, currentVersionId: 'v2' }));
  const snapshot = structuredClone(source);
  const copied = registerProfessorMission(source, createMissionCopyDraft(detail(source)), actor, {
    id: 'copy',
    createdAt: 'copy-date',
    copyFrom: 'original',
  });
  const mission = copied.professorMissions[0];
  assert.equal(mission.id, 'copy');
  assert.equal(mission.createdAt, 'copy-date');
  assert.equal(mission.visibility, 'private');
  assert.deepEqual(mission.overview, source.professorMissions[0].overview);
  assert.deepEqual(mission.datasetVersions, { practice: 'v1', linkage: 'v1' });
  assert.deepEqual(copied.professorMissions[1], source.professorMissions[0]);
  assert.equal(copied.datasets[0].missions.length, 2);
  assert.equal(copied.datasets[0].missions[1].versionNumber, '1.0');
  assert.deepEqual(source, snapshot);
});

test('copy authorization and dataset access are rechecked when registration is committed', () => {
  const source = sourceData();
  const draft = createMissionCopyDraft(detail(source));
  assert.throws(
    () =>
      registerProfessorMission(
        source,
        draft,
        { ...actor, account: 'professor02' },
        { id: 'copy', copyFrom: 'original' }
      ),
    /복제 권한/
  );
  assert.throws(
    () => registerProfessorMission(source, draft, actor, { id: 'copy', copyFrom: 'missing' }),
    /복제 권한/
  );
  const inactive = {
    ...source,
    datasets: source.datasets.map(dataset => ({ ...dataset, active: false })),
  };
  assert.throws(
    () => registerProfessorMission(inactive, draft, actor, { id: 'copy', copyFrom: 'original' }),
    /접근 권한/
  );
});

test('copied prepared linkage tables survive both source deletion and a second copy', () => {
  const source = sourceData();
  source.datasets.push({ ...source.datasets[0], id: 'population', missions: [] });
  source.professorMissions = structuredClone(managementMissions);
  const original = getProfessorMissionDetail(
    source.professorMissions,
    'chuncheon-population',
    source.datasets,
    actor
  );
  const copied = registerProfessorMission(source, createMissionCopyDraft(original), actor, {
    id: 'copy',
    copyFrom: original.mission.id,
  });
  const removed = deleteProfessorMission(copied, original.mission.id, actor);
  const resolved = getProfessorMissionDetail(
    removed.professorMissions,
    'copy',
    removed.datasets,
    actor
  );
  assert.ok(resolved.datasets.some(item => item.reference && item.version));
  const again = registerProfessorMission(removed, createMissionCopyDraft(resolved), actor, {
    id: 'copy-again',
    copyFrom: 'copy',
  });
  const resolvedAgain = getProfessorMissionDetail(
    again.professorMissions,
    'copy-again',
    again.datasets,
    actor
  );
  assert.ok(resolvedAgain.datasets.some(item => item.reference && item.version));
});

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
