import { missionSteps } from '../pages/student/missions/studentMissionData';

export const studentMissionNavigation = {
  list: { label: '실습 미션 목록' },
  overview: { label: '미션 개요' },
  dataset: { label: '데이터 선택' },
  profiling: { label: missionSteps[0] },
  governance: { label: missionSteps[1] },
  preprocessing: { label: missionSteps[2] },
};

export function getStudentMissionDestination(missionId, destination) {
  const item = studentMissionNavigation[destination];
  return {
    ...item,
    to:
      destination === 'list'
        ? '/student/missions'
        : `/student/missions/${encodeURIComponent(missionId)}/${destination}`,
  };
}
