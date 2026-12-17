import { missionStatusStyles } from '../../../../components/status/missionStatusStyles';

export default function PracticeProgressBar({ percent, status, label = '실습 진행률' }) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  const color = missionStatusStyles[status]?.progressClassName ?? 'bg-primary';
  return (
    <div className="flex min-w-28 items-center gap-2">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border"
      >
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <p className="w-9 shrink-0 text-right text-xs tabular-nums text-text">{value}%</p>
    </div>
  );
}
