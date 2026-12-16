export const getStudentMissionListStatus = mission =>
  mission.status === 'notStarted' ? 'notStarted' : 'inProgress';

export function getStudentMissionList(
  missions,
  { status = 'all', query = '', sort = 'default' } = {}
) {
  const search = query.trim().toLocaleLowerCase('ko-KR');
  const matches = missions.filter(
    mission =>
      (status === 'all' || getStudentMissionListStatus(mission) === status) &&
      [mission.title, mission.professor].some(value =>
        String(value ?? '')
          .toLocaleLowerCase('ko-KR')
          .includes(search)
      )
  );
  if (sort === 'title') matches.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return matches;
}
