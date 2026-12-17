import { missionStatusStyles } from '../../../../components/status/missionStatusStyles.js';

export const missionSteps = [
  '데이터 프로파일링',
  '보안 및 거버넌스 판단',
  '데이터 전처리',
  '데이터 분석',
  '시각화 및 대시보드',
  '결과 작성 및 제출',
];

// One preview mission for each list category: unstarted, working, and experienced.
export const studentMissionListIds = [
  'living-environment',
  'chuncheon-population',
  'regional-consumption',
];

// Preview missions until student mission APIs are connected.
export const studentMissions = [
  {
    id: 'chuncheon-population',
    title: '춘천시 인구 변화 및 지역 격차 분석',
    professor: '김OO 교수',
    datasetCount: 4,
    completedSteps: 2,
    totalSteps: missionSteps.length,
    status: 'inProgress',
  },
  {
    id: 'regional-living-linkage',
    title: '지역별 생활환경 분석',
    professor: '이OO 교수',
    datasetCount: 3,
    completedSteps: 0,
    totalSteps: missionSteps.length,
    status: 'notStarted',
  },
  {
    id: 'public-facilities',
    title: '공공시설 분포 및 접근성 분석',
    professor: '이OO 교수',
    datasetCount: 3,
    completedSteps: 0,
    totalSteps: missionSteps.length,
    status: 'notStarted',
  },
  {
    id: 'traffic-safety',
    title: '지역별 교통사고 및 안전 현황 분석',
    professor: '김OO 교수',
    datasetCount: 5,
    completedSteps: 0,
    totalSteps: missionSteps.length,
    status: 'notStarted',
  },
  {
    id: 'welfare-demand',
    title: '고령화 추이 및 복지 수요 분석',
    professor: '박OO 교수',
    datasetCount: 3,
    completedSteps: missionSteps.length,
    totalSteps: missionSteps.length,
    status: 'submitted',
  },
  {
    id: 'regional-consumption',
    title: '지역별 소비 패턴 및 상권 특성 분석',
    professor: '이OO 교수',
    datasetCount: 3,
    completedSteps: missionSteps.length,
    totalSteps: missionSteps.length,
    status: 'reviewed',
    submittedAt: '2026-11-27T06:00:00Z',
    feedback: {
      reviewedAt: '2026-12-08T11:30:00Z',
      content:
        '데이터의 분류와 분석 기준을 적절하게 작성하였습니다.\n\n지역별 소비 패턴의 차이를 시각화하여 비교한 점이 좋습니다. 지역 간 비교 시 분석 기간과 인구 규모를 함께 확인해 주세요.\n\n향후에는 업종별 구성과 지역 특성을 함께 고려하여 분석 범위를 확장해 보시기 바랍니다.',
    },
  },
  {
    id: 'living-environment',
    title: '생활폐기물 발생 추이 및 지역별 특성 분석',
    professor: '박OO 교수',
    datasetCount: 2,
    completedSteps: 1,
    totalSteps: missionSteps.length,
    status: 'inProgress',
  },
];

export const missionStatuses = {
  notStarted: {
    label: '미진행',
    description: '배정 후 실습을 시작하지 않음',
    className: 'text-muted',
    badgeClassName: 'bg-background text-muted',
    action: '실습 시작하기',
    preparationMessage: '미션별 실습 화면은 준비 중입니다.',
  },
  inProgress: {
    label: '진행 중',
    description: '실습 시작 후 제출 전',
    className: 'text-primary',
    badgeClassName: 'bg-soft-blue text-primary',
    action: '이어서 실습하기',
    preparationMessage: '미션별 실습 화면은 준비 중입니다.',
  },
  submitted: {
    ...missionStatusStyles.submitted,
    description: '최종 결과물 제출',
    action: '실습 결과 확인',
    notice: {
      title: '교수자 검토 대기',
      description: '교수자의 검토 및 피드백을 기다리고 있습니다.',
    },
    preparationMessage: '실습 결과 상세 화면은 준비 중입니다.',
  },
  reviewed: {
    ...missionStatusStyles.reviewed,
    description: '교수자 검토 및 피드백 완료',
    action: '피드백 확인',
    notice: {
      title: '피드백 등록 완료',
      description: '교수자의 검토 의견을 확인해 주세요.',
    },
    preparationMessage: '교수자 피드백 상세 화면은 준비 중입니다.',
  },
};
