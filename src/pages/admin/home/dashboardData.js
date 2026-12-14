export function createAccessHistory(days = 7, accounts = {}, now = new Date()) {
  const count = (total = 0, rate) => Math.max(0, Math.min(total, Math.round(total * rate)));
  return Array.from({ length: days }, (_, index) => {
    const offset = days - index - 1;
    const date = new Date(now.getTime() - offset * 86400000);
    const day = 29 - offset;
    return {
      date: new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        month: '2-digit',
        day: '2-digit',
      })
        .format(date)
        .replace('/', '.'),
      students: count(accounts.students, 0.35 + day * 0.012 + Math.sin(day * 1.4) * 0.1),
      professors: count(accounts.professors, 0.25 + day * 0.009 + Math.sin(day * 1.7) * 0.1),
    };
  });
}

export function getAdminDashboardData(datasets, users, missionCatalog) {
  const missions = new Map();
  for (const dataset of datasets) {
    for (const mission of dataset.missions ?? []) missions.set(mission.id, mission);
  }
  for (const mission of missionCatalog) missions.set(mission.id, mission);
  const activeUsers = users.filter(user => user.status === 'active').length;
  const activeDatasets = datasets.filter(dataset => dataset.active).length;
  const assignedDatasetIds = new Set(missionCatalog.flatMap(mission => mission.datasetIds ?? []));
  return {
    accountCount: users.length,
    activeAccountCount: activeUsers,
    inactiveAccountCount: users.length - activeUsers,
    activeAccountRate: users.length ? Math.round((activeUsers / users.length) * 1000) / 10 : 0,
    datasetCount: datasets.length,
    activeDatasetCount: activeDatasets,
    inactiveDatasetCount: datasets.length - activeDatasets,
    usedDatasetCount: datasets.filter(
      dataset => dataset.missions?.length || assignedDatasetIds.has(dataset.id)
    ).length,
    missionCount: missions.size,
    operatingMissionCount: [...missions.values()].filter(mission =>
      mission.visibility ? mission.visibility === 'public' : mission.status === 'active'
    ).length,
  };
}
