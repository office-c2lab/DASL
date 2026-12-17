import test from 'node:test';
import assert from 'node:assert/strict';
import { getMissionOverview } from '../src/pages/student/missions/overview/studentMissionOverviewData.js';
import {
  getMissionObjectives,
  resolveStudentMissionContent,
} from '../src/pages/student/missions/shared/missionObjectives.js';
import { studentMissions } from '../src/pages/student/missions/shared/studentMissionData.js';
import { missionDeliverables } from '../src/pages/student/missions/shared/missionDeliverables.js';
import { getMissionDatasets } from '../src/pages/student/missions/dataset/studentMissionDatasetData.js';
import { getStudentPracticeMission } from '../src/pages/student/missions/shared/studentMissionCatalog.js';

const example = studentMissions.find(mission => mission.id === 'chuncheon-population');

test('student practice resolves visible default missions even when the old management catalog is empty or unrelated', () => {
  for (const professorMissions of [undefined, [], [{ id: 'another-mission' }]]) {
    assert.equal(getStudentPracticeMission({ professorMissions }, example.id).title, example.title);
    assert.equal(getStudentPracticeMission({ professorMissions }, 'unknown'), null);
  }
  const registered = { id: example.id, title: '직접 수정한 미션', datasetIds: [] };
  const data = { professorMissions: [registered] };
  assert.equal(getStudentPracticeMission(data, example.id), registered);
  assert.deepEqual(getStudentPracticeMission(data, example.id).datasetIds, []);
});

test('default mission objectives pair every goal with its explanation including governance', () => {
  const overview = getMissionOverview(example);
  const items = getMissionObjectives(overview);
  assert.equal(items.length, 4);
  assert.ok(items.every(item => item.title && item.description));
  assert.match(items[1].description, /민감도/);
  assert.match(items[2].description, /인구/);
});

test('professor authored content replaces example prose without replacing student progress', () => {
  const authored = {
    id: example.id,
    title: '교수자가 수정한 제목',
    description: '수정 소개',
    category: '기타',
    professor: '담당 교수',
    datasetIds: ['new-data'],
    status: 'notStarted',
    completedSteps: 0,
    overview: {
      background: '직접 작성한 배경',
      institution: '기관',
      department: '부서',
      role: '분석가',
      goals: ['작성한 목표'],
      instructions: [
        {
          title: '수행 안내',
          description: '작성한 설명',
          analysisScope: [{ label: '범위', description: '2026년' }],
        },
      ],
    },
  };
  const before = structuredClone(authored);
  const resolved = resolveStudentMissionContent(example, authored);
  assert.equal(resolved.title, authored.title);
  assert.equal(resolved.status, example.status);
  assert.equal(resolved.completedSteps, example.completedSteps);
  const overview = getMissionOverview(resolved);
  assert.equal(overview.background, authored.overview.background);
  assert.equal(overview.role, '분석가');
  assert.deepEqual(getMissionObjectives(overview), [
    {
      title: '작성한 목표',
      description: '작성한 설명',
      analysisScope: [{ label: '범위', description: '2026년' }],
    },
  ]);
  assert.deepEqual(overview.deliverables, missionDeliverables);
  assert.deepEqual(authored, before);
});

test('unmatched legacy goal or instruction rows are retained', () => {
  assert.deepEqual(
    getMissionObjectives({
      goals: ['목표'],
      instructions: [{ description: '설명' }, { title: '추가 안내', description: '추가 설명' }],
    }),
    [
      { title: '목표', description: '설명' },
      { title: '추가 안내', description: '추가 설명' },
    ]
  );
});

test('student datasets follow explicit mission assignments instead of old example assignments', () => {
  const datasets = [
    { id: 'population', active: true },
    { id: 'new-data', active: true },
    { id: 'inactive', active: false },
  ];
  assert.deepEqual(
    getMissionDatasets(example.id, datasets, { datasetIds: ['new-data', 'inactive', 'missing'] }),
    [datasets[1]]
  );
  assert.deepEqual(getMissionDatasets(example.id, datasets, { datasetIds: [] }), []);
  assert.deepEqual(getMissionDatasets(example.id, datasets), [datasets[0]]);
});
