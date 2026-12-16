export const resultTabs = [
  { key: 'all', label: '전체' },
  { key: 'submitted', label: '제출 완료' },
  { key: 'reviewed', label: '검토 완료' },
];

export function getStudentResults(missions, { status = 'all', query = '', sort = 'recent' } = {}) {
  const search = query.trim().toLocaleLowerCase('ko-KR');
  return missions
    .filter(mission => ['submitted', 'reviewed'].includes(mission.status))
    .filter(mission => status === 'all' || mission.status === status)
    .filter(mission =>
      [mission.title, mission.professor].some(value =>
        String(value || '')
          .toLocaleLowerCase('ko-KR')
          .includes(search)
      )
    )
    .sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title, 'ko')
        : (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0)
    );
}

export function getStudentResultMissions(records, { query = '', sort = 'recent' } = {}) {
  const grouped = new Map();
  for (const record of getStudentResults(records)) {
    const rounds = grouped.get(record.id) ?? new Map();
    const number = record.roundNumber ?? 1;
    if (!rounds.has(number)) rounds.set(number, { ...record, roundNumber: number });
    grouped.set(record.id, rounds);
  }
  const missions = [];
  for (const rounds of grouped.values()) {
    const all = getStudentResults([...rounds.values()]);
    const { id, title, professor, submittedAt } = all[0];
    missions.push({ id, title, professor, submittedAt, rounds: all, roundCount: all.length });
  }
  const search = query.trim().toLocaleLowerCase('ko-KR');
  return missions
    .filter(mission =>
      [mission.title, mission.professor].some(value =>
        String(value || '')
          .toLocaleLowerCase('ko-KR')
          .includes(search)
      )
    )
    .sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title, 'ko')
        : (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0)
    );
}
