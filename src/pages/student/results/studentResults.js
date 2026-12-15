export const resultTabs = [
  { key: 'all', label: '전체' },
  { key: 'submitted', label: '제출 완료' },
  { key: 'reviewed', label: '검토 완료' },
];

export function getStudentResults(
  missions,
  { status = 'all', category = '', query = '', sort = 'recent' } = {}
) {
  const search = query.trim().toLocaleLowerCase('ko-KR');
  return missions
    .filter(mission => ['submitted', 'reviewed'].includes(mission.status))
    .filter(mission => status === 'all' || mission.status === status)
    .filter(mission => !category || mission.category === category)
    .filter(mission =>
      [mission.title, mission.category, mission.professor].some(value =>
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
