import { replaceRestoredMissionWork } from '../pages/student/missions/shared/practiceCheckpoint.js';

export function projectReadOnlyPracticeState(live, snapshot, studentId, missionId) {
  return {
    ...live,
    ...replaceRestoredMissionWork(live, snapshot, studentId, missionId),
    ...Object.fromEntries(
      Object.entries(live)
        .filter(([, value]) => typeof value === 'function')
        .map(([key]) => [key, () => false])
    ),
  };
}
