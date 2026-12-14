import test from 'node:test';
import assert from 'node:assert/strict';
import { getAdminDashboardData } from '../src/pages/admin/home/dashboardData.js';

test('admin dashboard counts account states, unique missions and dataset use', () => {
  const datasets = [
    {
      id: 'shared',
      active: true,
      missions: [
        { id: 'first', status: 'active' },
        { id: 'legacy', status: 'active' },
      ],
    },
    { id: 'assigned', active: true, missions: [] },
    { id: 'inactive', active: false, missions: [{ id: 'first', status: 'active' }] },
    { id: 'unused', active: true },
  ];
  const users = [
    { role: 'admin', status: 'active' },
    { role: 'professor', status: 'active' },
    { role: 'student', status: 'inactive' },
  ];
  const missions = [
    { id: 'first', visibility: 'private' },
    { id: 'second', visibility: 'public', datasetIds: ['assigned', 'shared'] },
    { id: 'draft', visibility: 'draft' },
  ];
  const snapshot = structuredClone({ datasets, users, missions });
  assert.deepEqual(getAdminDashboardData(datasets, users, missions), {
    accountCount: 3,
    activeAccountCount: 2,
    inactiveAccountCount: 1,
    activeAccountRate: 66.7,
    datasetCount: 4,
    activeDatasetCount: 3,
    inactiveDatasetCount: 1,
    usedDatasetCount: 3,
    missionCount: 4,
    operatingMissionCount: 2,
  });
  assert.deepEqual({ datasets, users, missions }, snapshot);
});

test('admin dashboard supports an empty catalog without invalid percentages', () => {
  const result = getAdminDashboardData([], [], []);
  assert.ok(Object.values(result).every(value => value === 0));
});
