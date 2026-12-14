import { canManageUser, getActiveProfessor } from '../../admin/users/userAccess.js';
import { canViewDataset } from '../../admin/datasets/datasetAccess.js';
import { getMissionDatasets } from '../../student/missions/dataset/studentMissionDatasetData.js';
import {
  getOwnedManagementMissions,
  managementMissions,
} from '../missions/missionManagementData.js';

const isSubmitted = row => ['submitted', 'reviewed'].includes(row.status);
const getStatusCounts = rows => ({
  submitted: rows.filter(isSubmitted).length,
  inProgress: rows.filter(row => row.status === 'inProgress').length,
  notStarted: rows.filter(row => row.status === 'notStarted').length,
});

export function getProfessorDashboardData(data, actor, rows) {
  const professor = getActiveProfessor(data, actor);
  const students = professor ? data.users.filter(user => canManageUser(data, actor, user)) : [];
  const missions = professor
    ? getOwnedManagementMissions(data.professorMissions ?? managementMissions, actor).filter(
        mission => mission.visibility !== 'draft'
      )
    : [];
  const ownedMissionIds = new Set(missions.map(mission => mission.id));
  const practiceRows = rows.filter(row => ownedMissionIds.has(row.mission.id));
  const missionSummaries = missions.map(mission => {
    const assigned = practiceRows.filter(row => row.mission.id === mission.id);
    return {
      ...mission,
      ...getStatusCounts(assigned),
      assignedCount: assigned.length,
      started: assigned.some(row => row.status !== 'notStarted'),
      percent: assigned.length
        ? Math.round(assigned.reduce((sum, row) => sum + row.percent, 0) / assigned.length)
        : 0,
    };
  });
  const datasets = professor
    ? (data.datasets ?? []).filter(dataset => canViewDataset(dataset, actor))
    : [];
  const usedDatasetIds = new Set(
    missions.flatMap(
      mission =>
        mission.datasetIds ??
        getMissionDatasets(mission.id, data.datasets ?? []).map(dataset => dataset.id)
    )
  );
  const usedDatasets = datasets.filter(dataset => usedDatasetIds.has(dataset.id));
  const practiceStatus = getStatusCounts(practiceRows);
  return {
    studentCount: students.length,
    activeStudentCount: students.filter(student => student.status === 'active').length,
    missionCount: missions.length,
    startedMissionCount: missionSummaries.filter(mission => mission.started).length,
    notStartedMissionCount: missionSummaries.filter(mission => !mission.started).length,
    submissionCount: practiceStatus.submitted,
    reviewedCount: practiceRows.filter(row => row.status === 'reviewed').length,
    pendingCount: practiceRows.filter(row => row.status === 'submitted').length,
    practiceCount: practiceRows.length,
    practiceStatus,
    submissionRate: practiceRows.length
      ? Math.round((practiceStatus.submitted / practiceRows.length) * 1000) / 10
      : 0,
    averageProgress: practiceRows.length
      ? Math.round(practiceRows.reduce((sum, row) => sum + row.percent, 0) / practiceRows.length)
      : 0,
    datasetCount: datasets.length,
    availableDatasetCount: datasets.filter(
      dataset =>
        dataset.active && dataset.versions?.some(version => version.id === dataset.currentVersionId)
    ).length,
    usedDatasetCount: usedDatasets.length,
    unusedDatasetCount: datasets.length - usedDatasets.length,
    missions: missionSummaries,
    recentSubmissions: practiceRows
      .filter(isSubmitted)
      .sort((a, b) => String(b.submittedAt ?? '').localeCompare(String(a.submittedAt ?? '')))
      .slice(0, 5),
  };
}

export function formatDashboardSubmittedAt(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '—';
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Seoul',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map(part => [part.type, part.value])
  );
  return `${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
}
