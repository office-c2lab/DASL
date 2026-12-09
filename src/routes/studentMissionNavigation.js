import { missionSteps } from '../pages/student/missions/shared/studentMissionData.js';

export const studentMissionStepDestinations = [
  'profiling',
  'governance',
  'preprocessing',
  'linkage',
  'analysis',
  'visualization',
  'submission',
];

export const studentMissionNavigation = {
  list: { label: '실습 미션 목록' },
  overview: { label: '미션 개요' },
  dataset: { label: '데이터 선택' },
  result: { label: '실습 결과 확인', path: 'submission?view=result' },
  linkageSettings: { label: '연계 설정', path: 'linkage/settings' },
  ...Object.fromEntries(
    studentMissionStepDestinations.map((destination, index) => [
      destination,
      { label: missionSteps[index] },
    ])
  ),
};

export function getStudentMissionDestination(missionId, destination) {
  const item = studentMissionNavigation[destination];
  return {
    ...item,
    to:
      destination === 'list'
        ? '/student/missions'
        : `/student/missions/${encodeURIComponent(missionId)}/${item.path ?? destination}`,
  };
}
