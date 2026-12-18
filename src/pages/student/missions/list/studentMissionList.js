export const getStudentMissionListStatus = mission =>
  mission.status === 'notStarted' ? 'notStarted' : 'inProgress';

export function getStudentMissionFilterStatus(mission) {
  if (mission.hasSubmissionHistory || hasStudentMissionSubmissionHistory(mission))
    return 'experienced';
  return mission.status === 'notStarted' ? 'unstarted' : 'working';
}

export function hasStudentMissionSubmissionHistory(
  mission,
  { submissions = [], history = [], checkpoint, studentId } = {}
) {
  return Boolean(
    submissions.length ||
    history.length ||
    checkpoint?.work?.submissionState?.submissions?.[JSON.stringify([studentId, mission.id])]
      ?.length ||
    checkpoint?.progress?.hasSubmission ||
    ['submitted', 'reviewed'].includes(checkpoint?.progress?.status) ||
    mission.hasSubmissionHistory ||
    mission.hasSubmission ||
    ['submitted', 'reviewed'].includes(mission.status)
  );
}

export function getStudentMissionList(
  missions,
  { status = 'all', query = '', sort = 'default' } = {}
) {
  const search = query.trim().toLocaleLowerCase('ko-KR');
  const matches = missions.filter(
    mission =>
      (status === 'all' ||
        (['unstarted', 'working', 'experienced'].includes(status)
          ? getStudentMissionFilterStatus(mission) === status
          : getStudentMissionListStatus(mission) === status)) &&
      [mission.title, mission.professor].some(value =>
        String(value ?? '')
          .toLocaleLowerCase('ko-KR')
          .includes(search)
      )
  );
  if (sort === 'title') matches.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return matches;
}
