import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { missionStatuses, missionSteps } from './studentMissionData';
import { getMissionDeadline } from './missionDeadline';

export default function StudentMissionCard({ mission }) {
  const navigate = useNavigate();
  const status = missionStatuses[mission.status];
  const progress = Math.round((mission.completedSteps / mission.totalSteps) * 100);
  const inProgress = mission.status === 'inProgress';
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);
  const deadline = canPractice ? getMissionDeadline(mission.dueDate) : null;
  const nextStep = missionSteps[mission.completedSteps];

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs">
        <span className="text-muted">{mission.category}</span>
        <span
          title={status.description}
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${status.badgeClassName}`}
        >
          {status.label}
          <span className="sr-only">: {status.description}</span>
        </span>
      </div>
      <h2 className="text-base leading-6 font-semibold text-text">{mission.title}</h2>
      <p className="mt-1.5 mb-4 text-sm leading-5 text-muted">{mission.description}</p>
      <dl className="mt-auto space-y-3 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">담당 교수자</dt>
          <dd className="text-text">{mission.professor}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">활용 데이터셋</dt>
          <dd className="text-text">{mission.datasetCount}개</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-muted">제출 기한</dt>
          <dd className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-text">
            <time dateTime={mission.dueDate}>{mission.dueDate.replaceAll('-', '.')}</time>
            {deadline && (
              <span
                aria-label={deadline.description}
                className={`whitespace-nowrap font-semibold tabular-nums ${deadline.days >= 0 ? 'text-primary' : 'text-muted'}`}
              >
                {deadline.label}
              </span>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-5 border-t border-border pt-4">
        {status.notice ? (
          <div className="space-y-1.5">
            <p className={`text-xs font-semibold ${status.className}`}>{status.notice.title}</p>
            <p className="text-xs leading-5 text-muted">{status.notice.description}</p>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-text">실습 진행률</span>
              <span className="flex items-center gap-2 text-muted">
                {mission.completedSteps}/{mission.totalSteps} 단계
                <strong className={`font-semibold ${progress > 0 ? 'text-primary' : 'text-text'}`}>
                  {progress}%
                </strong>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`${mission.title} 실습 진행률`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-valuetext={`${mission.totalSteps}단계 중 ${mission.completedSteps}단계 완료, ${progress}%`}
              className="h-1.5 overflow-hidden rounded-full bg-background"
            >
              <div style={{ width: `${progress}%` }} className="h-full rounded-full bg-primary" />
            </div>
            {nextStep && (
              <div className="mt-2 flex items-start justify-between gap-3 text-xs leading-5">
                <span className="shrink-0 text-muted">다음 실습 단계</span>
                <span className="text-right font-medium text-text">{nextStep}</span>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          aria-label={`${mission.title} ${status.action}`}
          onClick={() => {
            if (mission.status === 'notStarted' || mission.status === 'expired') {
              navigate(`/student/missions/${encodeURIComponent(mission.id)}/overview`);
            } else {
              toast.info(status.preparationMessage);
            }
          }}
          className={`mt-2 w-full gap-2 ${inProgress ? 'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary' : secondaryButtonClass}`}
        >
          {status.action}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
