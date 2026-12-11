import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMissionRegistrationDatasets,
  normalizeMissionRegistration,
  registerProfessorMission,
  setProfessorMissionVisibility,
  validateMissionRegistration,
} from '../src/pages/professor/missions/missionRegistration.js';
import {
  getOwnedManagementMissions,
  filterManagementMissions,
} from '../src/pages/professor/missions/missionManagementData.js';

const actor = { role: 'professor', account: 'professor01', name: '담당 교수자' };
const version = { id: 'v3', version: '3.0' };
const datasets = [
  {
    id: 'public',
    name: '공용',
    scope: 'public',
    ownerRole: 'admin',
    ownerAccount: 'admin01',
    active: true,
    versions: [version],
    currentVersionId: 'v3',
    missions: [],
  },
  {
    id: 'mine',
    name: '본인',
    scope: 'professor',
    ownerRole: 'professor',
    ownerAccount: actor.account,
    active: true,
    versions: [version],
    currentVersionId: 'v3',
    missions: [],
  },
  {
    id: 'other',
    name: '다른 교수자',
    scope: 'professor',
    ownerRole: 'professor',
    ownerAccount: 'professor02',
    active: true,
    versions: [version],
    currentVersionId: 'v3',
    missions: [],
  },
  { id: 'inactive', scope: 'public', active: false, versions: [version], currentVersionId: 'v3' },
  { id: 'no-version', scope: 'public', active: true, versions: [] },
  {
    id: 'linkage',
    name: '연계 자료',
    purpose: 'linkage',
    scope: 'public',
    active: true,
    versions: [version],
    currentVersionId: 'v3',
    missions: [],
  },
];

function draft(overrides = {}) {
  return {
    title: '  신규 미션  ',
    category: '인구·사회',
    description: '  미션 소개  ',
    background: '실습 배경',
    institution: '소속 기관',
    department: '담당 부서',
    role: '분석 담당자',
    visibility: 'private',
    datasetIds: ['public', 'mine', 'public'],
    goals: [{ id: 'goal', value: '  목표  ' }],
    instructions: [{ id: 'instruction', title: '  안내 제목  ', description: '수행 안내 설명' }],
    deliverables: [{ id: 'deliverable', title: '보고서', description: '결과물 설명' }],
    ...overrides,
  };
}
const identity = { id: 'new-mission', createdAt: '2026-12-10T00:00:00Z' };

test('mission dataset selection permits active public and own datasets with a current version', () => {
  assert.deepEqual(
    getMissionRegistrationDatasets(datasets, actor).map(dataset => dataset.id),
    ['public', 'mine', 'linkage']
  );
});

test('mission registration stores the student overview fields and pins unique dataset versions', () => {
  const original = { datasets, professorMissions: [] };
  const result = registerProfessorMission(original, draft(), actor, identity);
  const mission = result.professorMissions[0];
  assert.equal(mission.title, '신규 미션');
  assert.equal(mission.description, '미션 소개');
  assert.equal(mission.ownerAccount, actor.account);
  assert.equal(mission.professor, actor.name);
  assert.equal(mission.visibility, 'private');
  assert.equal(mission.datasetCount, 2);
  assert.deepEqual(mission.linkageDatasetIds, []);
  assert.deepEqual(mission.datasetVersions, { public: 'v3', mine: 'v3' });
  assert.deepEqual(mission.overview.goals, ['목표']);
  assert.deepEqual(mission.overview.instructions, [
    { title: '안내 제목', description: '수행 안내 설명' },
  ]);
  assert.equal(mission.overview.institution, '소속 기관');
  assert.equal(mission.totalSteps, 7);
  assert.equal(Object.hasOwn(mission, 'dueDate'), false);
  assert.deepEqual(original.professorMissions, []);
  for (const dataset of result.datasets.slice(0, 2)) {
    assert.equal(dataset.missions[0].id, mission.id);
    assert.equal(dataset.missions[0].versionNumber, '3.0');
    assert.equal(dataset.missions[0].professorAccount, actor.account);
  }
  assert.equal(result.datasets[2], datasets[2]);
  assert.deepEqual(datasets[0].missions, []);
});

test('practice and linkage assignments retain separate purposes, versions and dataset relations', () => {
  const result = registerProfessorMission(
    { datasets, professorMissions: [] },
    draft({ datasetIds: ['public'], linkageDatasetIds: ['linkage', 'linkage'] }),
    actor,
    identity
  );
  const mission = result.professorMissions[0];
  assert.deepEqual(mission.datasetIds, ['public']);
  assert.deepEqual(mission.linkageDatasetIds, ['linkage']);
  assert.equal(mission.datasetCount, 2);
  assert.deepEqual(mission.datasetVersions, { public: 'v3', linkage: 'v3' });
  assert.equal(result.datasets[0].missions[0].purpose, 'practice');
  assert.equal(
    result.datasets.find(dataset => dataset.id === 'linkage').missions[0].purpose,
    'linkage'
  );
});

test('a mission needs practice data and cannot assign the same dataset to both purposes', () => {
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets },
        draft({ datasetIds: [], linkageDatasetIds: ['public'] }),
        actor,
        identity
      ),
    /실습용 데이터셋/
  );
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets },
        draft({ datasetIds: ['public'], linkageDatasetIds: ['public'] }),
        actor,
        identity
      ),
    /중복 지정/
  );
  for (const id of ['other', 'inactive', 'deleted']) {
    assert.throws(
      () =>
        registerProfessorMission(
          { datasets },
          draft({ datasetIds: ['public'], linkageDatasetIds: [id] }),
          actor,
          identity
        ),
      /활성 상태와 접근 권한/
    );
  }
});

test('required overview content rejects whitespace and incomplete repeatable rows', () => {
  assert.deepEqual(validateMissionRegistration(draft(), datasets, actor), []);
  const errors = validateMissionRegistration(
    draft({
      title: ' ',
      goals: [],
      instructions: [{ title: '제목', description: ' ' }],
      deliverables: [],
    }),
    datasets,
    actor
  );
  assert.equal(errors.length, 3);
  assert.equal(normalizeMissionRegistration(draft()).overview.instructions[0].id, undefined);
});

test('registration rechecks dataset availability and rejects missing, inactive and other-owner datasets', () => {
  for (const datasetIds of [[], ['other'], ['inactive'], ['no-version'], ['deleted']]) {
    assert.throws(
      () => registerProfessorMission({ datasets }, draft({ datasetIds }), actor, identity),
      /데이터셋/
    );
  }
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets: datasets.map(dataset => ({ ...dataset, active: false })) },
        draft(),
        actor,
        identity
      ),
    /활성 상태/
  );
});

test('registration prevents unauthorized actors, unsupported status and duplicate identifiers', () => {
  for (const invalid of [
    { role: 'student', account: 'student01' },
    { role: 'professor', account: '' },
  ]) {
    assert.throws(
      () => registerProfessorMission({ datasets }, draft(), invalid, identity),
      /로그인/
    );
  }
  assert.throws(
    () => registerProfessorMission({ datasets }, draft({ visibility: 'draft' }), actor, identity),
    /공개 상태/
  );
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets, professorMissions: [{ id: identity.id }] },
        draft(),
        actor,
        identity
      ),
    /이미 등록/
  );
});

test('registered missions and visibility counts remain isolated by owner', () => {
  const data = registerProfessorMission(
    { datasets, professorMissions: [] },
    draft(),
    actor,
    identity
  );
  const other = { id: 'someone-else', ownerAccount: 'professor02', visibility: 'public' };
  const missions = [...data.professorMissions, other];
  const changed = setProfessorMissionVisibility(missions, identity.id, true, actor);
  assert.equal(missions[0].visibility, 'private');
  assert.equal(changed[1], other);
  const own = getOwnedManagementMissions(changed, actor);
  assert.equal(own.length, 1);
  assert.equal(
    filterManagementMissions(own, { scope: 'public', category: '', query: '' }).length,
    1
  );
  assert.equal(
    setProfessorMissionVisibility(changed, identity.id, false, actor)[0].visibility,
    'private'
  );
  assert.throws(() => setProfessorMissionVisibility(missions, other.id, false, actor), /본인 미션/);
  assert.throws(
    () => setProfessorMissionVisibility(missions, identity.id, true, { ...actor, role: 'student' }),
    /본인 미션/
  );
});

test('mission registration enforces catalog purposes while legacy datasets remain practice data', () => {
  assert.deepEqual(
    getMissionRegistrationDatasets(datasets, actor, 'practice').map(dataset => dataset.id),
    ['public', 'mine']
  );
  assert.deepEqual(
    getMissionRegistrationDatasets(datasets, actor, 'linkage').map(dataset => dataset.id),
    ['linkage']
  );
  assert.throws(
    () =>
      registerProfessorMission({ datasets }, draft({ datasetIds: ['linkage'] }), actor, identity),
    /용도에 맞게/
  );
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets },
        draft({ datasetIds: ['public'], linkageDatasetIds: ['mine'] }),
        actor,
        identity
      ),
    /용도에 맞게/
  );
  const changed = datasets.map(dataset =>
    dataset.id === 'linkage' ? { ...dataset, purpose: 'practice' } : dataset
  );
  assert.throws(
    () =>
      registerProfessorMission(
        { datasets: changed },
        draft({ linkageDatasetIds: ['linkage'] }),
        actor,
        identity
      ),
    /용도에 맞게/
  );
});

test('all missions keep the four fixed deliverables regardless of supplied settings', () => {
  const expected = [
    '데이터 품질 및 보안성 판단 결과',
    '분석 조건 및 수행 내역',
    '사용자 정의 대시보드',
    '최종 분석 보고서',
  ];
  for (const deliverables of [undefined, [], [{ title: '임의 항목', description: '임의 설명' }]]) {
    const input = draft({ deliverables });
    assert.deepEqual(validateMissionRegistration(input, datasets, actor), []);
    const normalized = normalizeMissionRegistration(input);
    assert.deepEqual(
      normalized.overview.deliverables.map(item => item.title),
      expected
    );
    const saved = registerProfessorMission(
      { datasets, professorMissions: [] },
      input,
      actor,
      identity
    );
    assert.deepEqual(
      saved.professorMissions[0].overview.deliverables.map(item => item.title),
      expected
    );
  }
});
