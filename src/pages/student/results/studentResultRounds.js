import { getStudentResultMissions } from './studentResults.js';
import {
  getCurrentRoundSubmission,
  getPracticeRoundState,
} from '../missions/rounds/missionRounds.js';
import { getSubmittedArtifactSnapshot } from '../missions/submission/submissionArtifacts.js';
import { getSavedPracticeFeedback } from '../../professor/students/progress/practiceFeedback.js';

export function getStudentRoundResult({
  records,
  data,
  studentId,
  missionId,
  roundNumber,
  submissions = {},
}) {
  const number = Number(roundNumber);
  if (!Number.isSafeInteger(number) || number < 1) return null;
  const mission = getStudentResultMissions(records).find(item => item.id === missionId);
  const record = mission?.rounds.find(item => item.roundNumber === number);
  if (!record) return null;
  const round = getPracticeRoundState(data, studentId, missionId);
  const archive = round.history.find(item => item.number === number);
  if (record.archived ? !archive : number !== round.currentNumber) return null;
  const submission = record.archived
    ? archive &&
      getSubmittedArtifactSnapshot(archive.submission, { studentId, missionId, work: archive.work })
    : number === round.currentNumber
      ? getCurrentRoundSubmission(data, studentId, missionId, { submissionState: { submissions } })
      : null;
  const feedback =
    getSavedPracticeFeedback(
      data,
      studentId,
      missionId,
      submission?.submittedAt ?? record.submittedAt
    ) ?? record.feedback;
  return { mission: record, submission, feedback };
}
