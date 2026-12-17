import Tooltip from '../../../../components/tooltip/Tooltip';
import MissionStatusBadge from '../../../../components/status/MissionStatusBadge';
import { missionStatusStyles } from '../../../../components/status/missionStatusStyles';
import { Link, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { getStudentMissionDestination } from '../../../../routes/studentMissionNavigation';
import {
  primaryButtonClass,
  deepPrimaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { getStudentMissionListStatus } from './studentMissionList';
import { missionStatuses } from '../shared/studentMissionData';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentRoundSelectionStore } from '../../../../stores/useStudentRoundSelectionStore';

export default function StudentMissionCard({ mission }) {
  const navigate = useNavigate();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selectRound = useStudentRoundSelectionStore(state => state.selectRound);
  const datasets = useMissionDatasets(mission.id);
  const statusId = getStudentMissionListStatus(mission);
  const status = missionStatuses[statusId];
  const inProgress = getStudentMissionListStatus(mission) === 'inProgress';
  const action = status.action;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2 text-xs">
        {mission.hasSubmissionHistory && (
          <Tooltip
            as="span"
            content="이전에 완료한 미션"
            className="mr-auto inline-flex shrink-0 items-center text-primary"
          >
            <Check size={20} aria-hidden="true" />
            <span className="sr-only">이전에 완료한 미션</span>
          </Tooltip>
        )}
        {missionStatusStyles[statusId] ? (
          <MissionStatusBadge status={statusId} description={status.description} />
        ) : (
          <Tooltip
            as="span"
            content={status.description}
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${status.badgeClassName}`}
          >
            {status.label}
            <span className="sr-only">: {status.description}</span>
          </Tooltip>
        )}
      </div>
      <h2 className="text-base leading-6 font-semibold text-text">
        <Link
          to={getStudentMissionDestination(mission.id, 'overview').to}
          className="text-text hover:text-primary"
          onClick={() => selectRound(studentId, mission.id, mission.roundNumber ?? 1)}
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
        <button
          type="button"
          aria-label={`${mission.title} ${action}`}
          onClick={() => {
            selectRound(studentId, mission.id, mission.roundNumber ?? 1);
            navigate(
              getStudentMissionDestination(
                mission.id,
                inProgress ? (mission.resumeDestination ?? 'overview') : 'overview'
              ).to
            );
          }}
          className={`${inProgress ? deepPrimaryButtonClass : primaryButtonClass} mt-2 w-full gap-2`}
        >
          {action}
        </button>
      </div>
    </article>
  );
}
