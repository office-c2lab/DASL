import { getStudentResultRoundsPath } from './studentResultNavigation.js';
import { missionSteps } from '../pages/student/missions/shared/missionUiConfig.js';

export const studentMissionStepDestinations = [
  'profiling',
  'preprocessing',
  'analysis',
  'visualization',
  'submission',
];

export const studentMissionNavigation = {
  list: { label: '실습 미션 목록' },
  overview: { label: '미션 개요' },
  dataset: { label: '데이터 선택' },
  result: { label: '실습 결과 확인' },
  feedback: { label: '교수자 피드백 확인' },
  ...Object.fromEntries(
    studentMissionStepDestinations.map((destination, index) => [
      destination,
      { label: missionSteps[index] },
    ])
  ),
};

export const getStudentMissionRoundPath = (missionId, number) =>
  `/student/missions/${encodeURIComponent(missionId)}/rounds/${encodeURIComponent(number)}`;

export function getStudentMissionDestination(missionId, destination) {
  if (destination === 'governance') destination = 'profiling';
  const item = studentMissionNavigation[destination];
  return {
    ...item,
    to:
      destination === 'list'
        ? '/student/missions'
        : ['result', 'feedback'].includes(destination)
          ? getStudentResultRoundsPath(missionId)
          : `/student/missions/${encodeURIComponent(missionId)}/${item.path ?? destination}`,
  };
}
