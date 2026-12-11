import { missionStatuses } from '../../../student/missions/shared/studentMissionData';

export default function PracticeProgressBar({ percent, status, label = '실습 진행률' }) {
  return (
    <div className="flex min-w-20 items-center gap-2">
      <p className="shrink-0 text-xs tabular-nums text-text">{percent}%</p>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border"
      >
        <div
          className={`h-full rounded-full bg-current ${missionStatuses[status]?.className ?? 'text-primary'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
