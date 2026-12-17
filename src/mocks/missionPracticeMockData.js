import { missionSteps } from '../pages/student/missions/shared/studentMissionData.js';

const examples = [
  ['김민준', 'notStarted', 0, null],
  ['이서윤', 'inProgress', 1, 'governance'],
  ['박지우', 'inProgress', 2, 'preprocessing'],
  ['최도현', 'inProgress', 3, 'analysis'],
  ['정하은', 'inProgress', 4, 'visualization'],
  ['강서준', 'inProgress', 5, 'submission'],
  ['조하린', 'submitted', 6, 'submission'],
  ['윤시우', 'submitted', 6, 'submission'],
];

// Bind display-only practice examples to API mission IDs without changing server data.
export function getMockMissionPracticeRows(mission) {
  if (!mission?.id) return [];
  return examples.map(([name, status, completedSteps, currentStep], index) => {
    const studentId = `practice-student-${index + 1}`;
    return {
      id: JSON.stringify([studentId, mission.id]),
      student: { id: studentId, name, username: `student${String(index + 1).padStart(2, '0')}` },
      mission,
      status,
      completedSteps,
      totalSteps: missionSteps.length,
      percent: Math.round((completedSteps / missionSteps.length) * 100),
      currentStep,
    };
  });
}
