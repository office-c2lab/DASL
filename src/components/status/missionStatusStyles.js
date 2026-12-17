export const missionStatusStyles = {
  pending: {
    label: '검토 대기',
    className: 'text-muted',
    badgeClassName: 'bg-background text-muted',
  },
  submitted: {
    label: '제출 완료',
    className: 'text-primary',
    badgeClassName: 'bg-soft-blue text-primary',
    progressClassName: 'bg-primary',
  },
  reviewed: {
    label: '검토 완료',
    className: 'text-deep-blue',
    badgeClassName: 'bg-soft-blue text-deep-blue',
    progressClassName: 'bg-deep-blue',
  },
};
