import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { missionStatuses } from '../shared/studentMissionData';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { getMissionOverview } from './studentMissionOverviewData';
import MissionObjectivesList from '../../../../components/missions/MissionObjectivesList';
import { getMissionObjectives } from '../shared/missionObjectives';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7';
const headingClass = 'text-base font-semibold text-text sm:text-lg';
function MissionBackground({ overview }) {
  const highlighted = overview.backgroundHighlights ?? [];
  const fragments = highlighted.reduce(
    (parts, phrase) =>
      parts.flatMap(part => {
        if (typeof part !== 'string') return [part];
        return part.split(phrase).flatMap((text, index) =>
          index
            ? [
                <strong key={`${phrase}-${index}`} className="font-semibold text-text">
                  {phrase}
                </strong>,
                text,
              ]
            : [text]
        );
      }),
    [overview.background]
  );
  return (
    <p className="mt-4 max-w-prose text-[15px] leading-8 break-keep text-pretty text-text">
      {fragments}
    </p>
  );
}

export default function StudentMissionOverviewPage() {
  const { missionId } = useParams();
  const studentMissions = useStudentMissions();
  const mission = studentMissions.find(item => item.id === missionId);

  if (!mission)
    return (
      <section aria-label="미션을 찾을 수 없음" className={`${cardClass} space-y-4`}>
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={secondaryButtonClass}>
          목록으로
        </Link>
      </section>
    );

  const status = missionStatuses[mission.status];
  const overview = getMissionOverview(mission);
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);

  return (
    <section aria-labelledby="mission-overview-title" className="space-y-7 sm:space-y-8">
      <header className="space-y-4 border-b border-border pb-5">
        <div className="flex items-start gap-3">
          <Link
            to="/student/missions"
            aria-label="실습 미션 목록으로 돌아가기"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <h1
            id="mission-overview-title"
            className="min-w-0 flex-1 pt-1 break-words text-xl font-semibold text-text"
          >
            {mission.title}
          </h1>
        </div>
        <div
          aria-label="미션 요약"
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg bg-background px-4 py-3 text-sm"
        >
          <p className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0 text-muted">담당 교수자</span>
            <span className="font-medium break-words text-text">{mission.professor}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className={mission.status === 'notStarted' ? 'text-muted' : 'text-primary'}>
              {status.label}
            </span>
            <div
              role="progressbar"
              aria-label="실습 진행도"
              aria-valuemin={0}
              aria-valuemax={mission.totalSteps}
              aria-valuenow={mission.completedSteps}
              aria-valuetext={`${mission.completedSteps} / ${mission.totalSteps}단계`}
              className="h-1.5 w-20 overflow-hidden rounded-full bg-border sm:w-28"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${Math.min(100, Math.max(0, (mission.completedSteps / mission.totalSteps) * 100))}%`,
                }}
              />
            </div>
            <span className="font-medium whitespace-nowrap text-text tabular-nums">
              <span className="text-primary">{mission.completedSteps}</span> / {mission.totalSteps}
              단계
            </span>
          </div>
        </div>
      </header>

      <div className="min-w-0 space-y-6">
        <section aria-labelledby="mission-background-title" className={cardClass}>
          <h2 id="mission-background-title" className={headingClass}>
            실습 배경 및 역할
          </h2>
          <MissionBackground overview={overview} />
        </section>

        <section aria-labelledby="mission-goals-title" className={cardClass}>
          <h2 id="mission-goals-title" className={headingClass}>
            실습 수행 목표
          </h2>
          <div className="mt-5">
            <MissionObjectivesList objectives={getMissionObjectives(overview)} />
          </div>
        </section>
      </div>

      <StudentMissionActionBar
        missionId={mission.id}
        current="overview"
        previous="list"
        next={canPractice || mission.readOnlyRound ? 'dataset' : undefined}
      />
    </section>
  );
}
