import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import {
  primaryButtonClass,
  deepPrimaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { missionStatuses } from '../shared/studentMissionData';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentRoundSelectionStore } from '../../../../stores/useStudentRoundSelectionStore';

export default function StudentMissionCard({ mission, resultView = false }) {
  const navigate = useNavigate();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selectRound = useStudentRoundSelectionStore(state => state.selectRound);
  const datasets = useMissionDatasets(mission.id);
  const status = missionStatuses[mission.status];
  const inProgress = mission.status === 'inProgress';
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);
  const resultPath = getStudentMissionDestination(mission.id, 'result').to;
  const action = resultView ? '실습 결과 확인' : status.action;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-end gap-3 text-xs">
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
          to={resultView ? resultPath : getStudentMissionDestination(mission.id, 'overview').to}
          className="text-text hover:text-primary"
          aria-label={`${mission.title} 상세 정보 보기`}
        >
          {mission.title}
        </Link>
      </h2>
      <dl className="mt-auto space-y-3 pt-4 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">담당 교수자</dt>
          <dd className="text-text">{mission.professor}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">활용 데이터셋</dt>
          <dd className="text-text">{datasets.length}개</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">진행도</dt>
          <dd className="font-semibold text-primary tabular-nums">
            {mission.completedSteps} / {mission.totalSteps}단계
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
          aria-label={`${mission.title} ${action}`}
          onClick={() => {
            selectRound(studentId, mission.id, mission.roundNumber ?? 1);
            if (resultView) {
              navigate(resultPath);
            } else if (mission.status === 'submitted' && mission.hasSubmission) {
              navigate(getStudentMissionDestination(mission.id, 'submission').to);
            } else if (canPractice) {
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
          className={`${inProgress && !resultView ? deepPrimaryButtonClass : primaryButtonClass} mt-2 w-full gap-2`}
        >
          {action}
        </button>
      </div>
    </article>
  );
}
