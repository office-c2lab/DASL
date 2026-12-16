export const studentResultsPath = '/student/results';
export const getStudentResultRoundsPath = missionId =>
  `${studentResultsPath}/${encodeURIComponent(missionId)}`;
export const getStudentResultDetailPath = (missionId, roundNumber) =>
  `${getStudentResultRoundsPath(missionId)}/rounds/${encodeURIComponent(roundNumber)}`;
