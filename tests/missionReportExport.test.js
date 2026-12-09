import test from 'node:test';
import assert from 'node:assert/strict';
import { getReportExportRestriction } from '../src/pages/student/missions/submission/missionReportExport.js';
const policy = { resultFileExport: 'conditional' };
const dataset = { id: 'provided1', name: '제공 데이터', resultUsePolicy: 'inherit' };
const submission = { savedDashboard: { runs: [{ sourceSnapshot: { datasetId: 'provided1' } }] } };

test('report output follows global and source dataset policies at output time', () => {
  assert.equal(getReportExportRestriction(submission, policy, [dataset]), '');
  assert.match(
    getReportExportRestriction(submission, { resultFileExport: 'restricted' }, [dataset]),
    /플랫폼/
  );
  assert.match(
    getReportExportRestriction(submission, policy, [
      { ...dataset, resultUsePolicy: 'restricted', usageRestrictions: '외부 제공 금지' },
    ]),
    /제공 데이터.*외부 제공 금지/
  );
});

test('generated dataset output checks every upstream dataset and saved lineage', () => {
  const generated = {
    id: 'generated1',
    name: '연계 데이터',
    provenance: { sources: [{ id: dataset.id }] },
  };
  const nested = {
    id: 'generated2',
    name: '재연계',
    provenance: { sources: [{ id: generated.id }] },
  };
  const linked = { savedDashboard: { runs: [{ sourceSnapshot: { datasetId: nested.id } }] } };
  const blocked = { ...dataset, resultUsePolicy: 'restricted' };
  assert.match(
    getReportExportRestriction(linked, policy, [nested, generated, blocked]),
    /제공 데이터/
  );
  assert.equal(getReportExportRestriction(linked, policy, [nested, generated, dataset]), '');
  const historical = {
    savedDashboard: { runs: [{ sourceSnapshot: { lineageSources: [{ id: dataset.id }] } }] },
  };
  assert.match(getReportExportRestriction(historical, policy, [blocked]), /반출이 허용되지/);
});

test('deleted or unverifiable source policies prevent output without altering the snapshot', () => {
  const before = structuredClone(submission);
  assert.match(getReportExportRestriction(submission, policy, []), /확인할 수 없/);
  assert.match(
    getReportExportRestriction({ savedDashboard: { runs: [{ sourceSnapshot: {} }] } }, policy, [
      dataset,
    ]),
    /원본 데이터/
  );
  assert.deepEqual(submission, before);
});
