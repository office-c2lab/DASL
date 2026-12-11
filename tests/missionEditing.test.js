import test from 'node:test';
import assert from 'node:assert/strict';
import {
  registerProfessorMission,
  updateProfessorMission,
  validateMissionRegistration,
} from '../src/pages/professor/missions/missionRegistration.js';
import {
  createMissionDraft,
  getMissionFormDatasets,
} from '../src/pages/professor/missions/missionFormData.js';
import { getProfessorMissionDetail } from '../src/pages/professor/missions/missionDetailData.js';
import { managementMissions } from '../src/pages/professor/missions/missionManagementData.js';

const actor = { role: 'professor', account: 'professor01', name: '담당 교수자' };
const versions = [
  { id: 'v1', version: '1.0' },
  { id: 'v2', version: '2.0' },
];
function data() {
  const datasets = [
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
    {
      id: 'new',
      purpose: 'practice',
      scope: 'public',
      active: true,
      currentVersionId: 'v2',
      versions,
      missions: [],
    },
    {
      id: 'other',
      purpose: 'practice',
      scope: 'professor',
      ownerRole: 'professor',
      ownerAccount: 'professor02',
      active: true,
      currentVersionId: 'v2',
      versions,
      missions: [],
    },
  ];
  return registerProfessorMission(
    { datasets, professorMissions: [] },
    {
      title: '원본 미션',
      category: '인구·사회',
      description: '미션 소개',
      background: '실습 배경',
      institution: '소속 기관',
      department: '담당 부서',
      role: '데이터 분석 담당자',
      visibility: 'private',
      datasetIds: ['practice'],
      linkageDatasetIds: ['linkage'],
      goals: [{ value: '수행 목표' }],
      instructions: [
        {
          title: '안내',
          description: '내용',
          analysisScope: [{ label: '범위', description: '비교 기준' }],
        },
      ],
      deliverables: [{ title: '보고서', description: '보고서 내용' }],
    },
    actor,
    { id: 'mission', createdAt: 'created' }
  );
}
function detail(source) {
  return getProfessorMissionDetail(source.professorMissions, 'mission', source.datasets, actor);
}

test('registration and editing require institution, department and role, including non-whitespace values', () => {
  const source = data();
  const original = structuredClone(source);
  for (const [key, label] of [
    ['institution', '소속 기관'],
    ['department', '담당 부서'],
    ['role', '수행 역할'],
  ]) {
    for (const value of ['', '   ']) {
      const draft = { ...createMissionDraft(detail(source)), [key]: value };
      const error = new RegExp(label);
      assert.throws(
        () => registerProfessorMission(source, draft, actor, { id: 'new', createdAt: 'created' }),
        error
      );
      assert.throws(
        () => updateProfessorMission(source, 'mission', draft, actor, 'updated'),
        error
      );
    }
  }
  assert.deepEqual(source, original);
});

test('editing drafts keep required role fields and cannot mutate saved data', () => {
  const source = data();
  const original = structuredClone(source);
  const draft = createMissionDraft(detail(source));
  assert.deepEqual(validateMissionRegistration(draft, source.datasets, actor), []);
  draft.title = '미저장';
  draft.datasetIds.push('new');
  draft.instructions[0].analysisScope[0].description = '미저장 변경';
  assert.deepEqual(source, original);
});

test('saving edited content preserves ownership, creation time, assigned versions and analysis scopes', () => {
  const source = data();
  source.datasets = source.datasets.map(dataset => ({ ...dataset, currentVersionId: 'v2' }));
  const original = structuredClone(source);
  const draft = createMissionDraft(detail(source));
  draft.title = '수정한 미션';
  draft.visibility = 'public';
  const saved = updateProfessorMission(source, 'mission', draft, actor, 'updated');
  const mission = saved.professorMissions[0];
  assert.equal(mission.title, '수정한 미션');
  assert.equal(mission.ownerAccount, actor.account);
  assert.equal(mission.createdAt, 'created');
  assert.equal(mission.updatedAt, 'updated');
  assert.equal(mission.visibility, 'public');
  assert.deepEqual(mission.datasetVersions, { practice: 'v1', linkage: 'v1' });
  assert.deepEqual(mission.overview.instructions[0].analysisScope, [
    { label: '범위', description: '비교 기준' },
  ]);
  for (const dataset of saved.datasets.slice(0, 2)) {
    assert.equal(dataset.missions[0].name, '수정한 미션');
    assert.equal(dataset.missions[0].versionNumber, '1.0');
  }
  assert.deepEqual(source, original);
});

test('changing assignments updates dataset relations and pins only new assignments to the current version', () => {
  const source = data();
  const draft = createMissionDraft(detail(source));
  draft.datasetIds = ['new'];
  const saved = updateProfessorMission(source, 'mission', draft, actor, 'updated');
  assert.equal(saved.datasets[0].missions.length, 0);
  assert.equal(saved.datasets[2].missions[0].id, 'mission');
  assert.equal(saved.datasets[2].missions[0].purpose, 'practice');
  assert.equal(saved.datasets[1].missions[0].purpose, 'linkage');
  assert.deepEqual(saved.professorMissions[0].datasetVersions, { new: 'v2', linkage: 'v1' });
  assert.equal(saved.professorMissions[0].datasetCount, 2);
});

test('existing inactive or unavailable assignments remain selected while new inaccessible assignments are rejected', () => {
  const source = data();
  source.datasets = source.datasets.map(dataset =>
    dataset.id === 'practice' ? { ...dataset, active: false } : dataset
  );
  const existing = detail(source);
  const draft = createMissionDraft(existing);
  assert.ok(
    getMissionFormDatasets(source.datasets, actor, 'practice', existing).some(
      dataset => dataset.id === 'practice'
    )
  );
  assert.doesNotThrow(() => updateProfessorMission(source, 'mission', draft, actor, 'updated'));
  draft.datasetIds.push('other');
  assert.throws(
    () => updateProfessorMission(source, 'mission', draft, actor, 'updated'),
    /접근 권한/
  );
  draft.datasetIds = ['practice'];
  const removed = {
    ...source,
    datasets: source.datasets.filter(dataset => dataset.id !== 'practice'),
  };
  const preserved = updateProfessorMission(removed, 'mission', draft, actor, 'updated');
  assert.equal(preserved.professorMissions[0].datasetVersions.practice, 'v1');
});

test('other professors and unknown IDs cannot edit missions', () => {
  const source = data();
  const draft = createMissionDraft(detail(source));
  assert.throws(
    () =>
      updateProfessorMission(
        source,
        'mission',
        draft,
        { ...actor, account: 'professor02' },
        'updated'
      ),
    /본인 미션/
  );
  assert.throws(
    () => updateProfessorMission(source, 'missing', draft, actor, 'updated'),
    /본인 미션/
  );
});

test('editing example missions preserves prepared linkage reference tables', () => {
  const source = data();
  delete source.professorMissions;
  source.datasets.push({ ...source.datasets[0], id: 'population' });
  const existing = getProfessorMissionDetail(
    managementMissions,
    'chuncheon-population',
    source.datasets,
    actor
  );
  const reference = existing.datasets.find(item => item.reference);
  const saved = updateProfessorMission(
    source,
    'chuncheon-population',
    createMissionDraft(existing),
    actor,
    'updated'
  );
  const resolved = getProfessorMissionDetail(
    saved.professorMissions,
    'chuncheon-population',
    saved.datasets,
    actor
  );
  const retained = resolved.datasets.find(item => item.id === reference.id);
  assert.equal(retained.reference, true);
  assert.equal(retained.purpose, 'linkage');
  assert.equal(retained.version.id, reference.version.id);
});
