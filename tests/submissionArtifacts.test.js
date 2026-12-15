import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSubmissionArtifacts,
  getSubmittedArtifactSnapshot,
  submissionArtifactSections,
} from '../src/pages/student/missions/submission/submissionArtifacts.js';
import { runMissionProfiling } from '../src/pages/student/missions/profiling/missionProfiling.js';

function fixture() {
  const student = { id: 'student', name: '김민준' };
  const mission = { id: 'mission', title: '제출 결과 예시' };
  const columns = ['지역', '인구', '비고'];
  const sourceTable = [columns, ['A', '10', ''], ['A', '10', ''], ['B', '30', '검토']];
  const dataset = {
    id: 'population',
    name: '인구 자료',
    currentVersionId: 'v2',
    versions: [
      { id: 'v1', fileAssetId: 'source-file', columns, rowCount: 3 },
      { id: 'v2', columns: ['새 컬럼'], rowCount: 1 },
    ],
  };
  const operations = [{ kind: 'duplicate', column: '__all__', method: 'remove' }];
  const key = JSON.stringify([student.id, mission.id]);
  const datasetKey = JSON.stringify([student.id, mission.id, dataset.id]);
  const profiling = runMissionProfiling(
    { ...dataset, currentVersionId: 'v1' },
    columns,
    ['missing', 'duplicates', 'statistics'],
    sourceTable
  );
  const registered = {
    classifications: { 지역: 'general', 인구: 'general', 비고: 'sensitive' },
    decision: { sensitivity: 'internal', rationale: '기관 내부 검토용 자료' },
  };
  const run = {
    id: 'run-1',
    status: 'success',
    analysisType: 'query',
    completedAt: '2026-12-14T11:00:00Z',
    sourceSnapshot: {
      datasetId: dataset.id,
      versionId: 'v1',
      columns,
      fileAssetId: 'source-file',
      preparedRowCount: 2,
      preprocessingOperations: operations,
    },
    result: { columns, rows: [sourceTable[1], sourceTable[3]] },
  };
  return {
    mission,
    student,
    professorName: '담당 교수',
    dataset,
    sourceTable,
    missionState: {
      profilingRuns: { [datasetKey]: profiling },
      governanceReviews: {
        [datasetKey]: { v1: { registered, classifications: { 지역: 'identifier' } } },
      },
      qualityIssues: {
        [datasetKey]: [
          { id: 'old', versionId: 'v0', notes: '다른 파일 검토' },
          { id: 'current', versionId: 'v1', judgment: 'needs_check', notes: '제출 파일 검토' },
        ],
      },
    },
    analysisState: {
      runs: {
        [key]: [
          run,
          {
            ...run,
            id: 'other-dataset',
            sourceSnapshot: { ...run.sourceSnapshot, datasetId: 'other' },
          },
        ],
      },
    },
    savedDashboard: { runs: [run], dashboard: { widgets: [] } },
  };
}

test('submitted artifacts freeze the original file, registered judgments and exact preprocessing outcomes', () => {
  const input = fixture();
  const artifact = createSubmissionArtifacts(input);
  assert.equal(artifact.dataset.versionId, 'v1');
  assert.deepEqual(artifact.dataset.columns, ['지역', '인구', '비고']);
  assert.equal(artifact.profiling.rowCount, 3);
  assert.equal(artifact.profiling.missingCount, 2);
  assert.equal(artifact.profiling.duplicateRows, 1);
  assert.equal(artifact.governance.classifications.지역, 'general');
  assert.equal(artifact.preprocessing.originalRowCount, 3);
  assert.equal(artifact.preprocessing.resultRowCount, 2);
  assert.equal(artifact.preprocessing.history[0].affected, 1);
  assert.deepEqual(
    artifact.analysisRuns.map(run => run.id),
    ['run-1']
  );
  assert.deepEqual(
    artifact.qualityIssues.map(issue => issue.id),
    ['current']
  );
  assert.equal(artifact.qualityIssues[0].judgment, 'needs_check');
  assert.equal(artifact.qualityIssues[0].notes, '제출 파일 검토');
  const datasetKey = JSON.stringify(['student', 'mission', 'population']);
  input.missionState.qualityIssues[datasetKey][1].judgment = 'none';
  input.missionState.qualityIssues[datasetKey][1].notes = '제출 후 변경';
  assert.equal(artifact.qualityIssues[0].judgment, 'needs_check');
  assert.equal(artifact.qualityIssues[0].notes, '제출 파일 검토');
  input.savedDashboard.runs[0].result.rows[0][1] = 'changed';
  input.missionState.governanceReviews[
    JSON.stringify(['student', 'mission', 'population'])
  ].v1.registered.decision.rationale = 'changed';
  assert.equal(artifact.analysisRuns[0].result.rows[0][1], '10');
  assert.equal(artifact.governance.decision.rationale, '기관 내부 검토용 자료');
});

test('missing old source files leave unavailable outcomes unknown rather than inventing counts', () => {
  const input = fixture();
  const artifact = createSubmissionArtifacts({ ...input, sourceTable: null });
  assert.equal(artifact.profiling.duplicateRows, null);
  assert.equal(artifact.preprocessing.history[0].affected, null);
  assert.equal(artifact.preprocessing.resultRowCount, 2);
});

test('legacy artifact recovery requires the same saved submission identity and timestamp', () => {
  const submission = { id: 'saved', submittedAt: '2026-12-14T11:30:00Z' };
  const artifacts = createSubmissionArtifacts(fixture());
  const key = JSON.stringify(['student', 'mission']);
  const checkpoint = {
    studentId: 'student',
    missionId: 'mission',
    work: { submissionState: { submissions: { [key]: [{ ...submission, artifacts }] } } },
  };
  assert.equal(getSubmittedArtifactSnapshot(submission, checkpoint).artifacts, artifacts);
  assert.equal(
    getSubmittedArtifactSnapshot({ ...submission, submittedAt: 'different' }, checkpoint).artifacts,
    undefined
  );
  assert.equal(
    getSubmittedArtifactSnapshot({ ...submission, id: 'different' }, checkpoint).artifacts,
    undefined
  );
  const frozen = { ...submission, artifacts: { keep: 'own snapshot' } };
  assert.equal(getSubmittedArtifactSnapshot(frozen, checkpoint), frozen);
  assert.deepEqual(
    submissionArtifactSections.map(item => item.id),
    ['quality', 'execution', 'dashboard', 'report']
  );
});
