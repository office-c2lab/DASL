import { missionStatusStyles } from '../../../../components/status/missionStatusStyles.js';

export const missionSteps = [
  '데이터 프로파일링',
  '데이터 전처리',
  '데이터 분석',
  '시각화 및 보고서 작성',
  '결과 확인 및 제출',
];

// Earlier API summaries and checkpoints counted governance as a separate step.
export function getMissionCompletedSteps(value, totalSteps = 6) {
  const count = Math.max(0, Number(value) || 0);
  return Math.min(missionSteps.length, count - (totalSteps === 6 && count > 1 ? 1 : 0));
}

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
