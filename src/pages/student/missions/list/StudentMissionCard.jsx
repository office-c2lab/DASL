import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { missionStatuses } from '../shared/studentMissionData';
import { getMissionDeadline } from '../shared/missionDeadline';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';

export default function StudentMissionCard({ mission }) {
  const navigate = useNavigate();
  const datasets = useMissionDatasets(mission.id);
  const status = missionStatuses[mission.status];
  const inProgress = mission.status === 'inProgress';
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);
  const deadline = canPractice ? getMissionDeadline(mission.dueDate) : null;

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
      <h2 className="text-base leading-6 font-semibold text-text">
        <Link
          to={`/student/missions/${encodeURIComponent(mission.id)}/overview`}
          className="text-text hover:text-primary"
          aria-label={`${mission.title} 상세 정보 보기`}
        >
          {mission.title}
        </Link>
      </h2>
      <p className="mt-1.5 mb-4 text-sm leading-5 text-muted">{mission.description}</p>
      <dl className="mt-auto space-y-3 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">담당 교수자</dt>
          <dd className="text-text">{mission.professor}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">활용 데이터셋</dt>
          <dd className="text-text">{datasets.length}개</dd>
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
        {status.notice && (
          <div className="space-y-1.5">
            <p className={`text-xs font-semibold ${status.className}`}>{status.notice.title}</p>
            <p className="text-xs leading-5 text-muted">{status.notice.description}</p>
          </div>
        )}
        <button
          type="button"
          aria-label={`${mission.title} ${status.action}`}
          onClick={() => {
            if (canPractice || mission.status === 'expired') {
              navigate(
                getStudentMissionDestination(
                  mission.id,
                  inProgress ? mission.resumeDestination : 'overview'
                ).to
              );
            } else {
              toast.info(status.preparationMessage);
            }
          }}
          className={`mt-2 w-full gap-2 ${inProgress ? 'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary' : secondaryButtonClass}`}
        >
          {status.action}
        </button>
      </div>
    </article>
  );
}
