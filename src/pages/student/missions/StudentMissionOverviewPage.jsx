import { ArrowRight, FileText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { getMissionDeadline } from './missionDeadline';
import { studentMissions, missionStatuses } from './studentMissionData';
import { getMissionOverview } from './studentMissionOverviewData';
import MissionOverviewDatasets from './MissionOverviewDatasets';
import useMissionDatasets from '../../../hooks/useMissionDatasets';

const cardClass = 'rounded-2xl border border-border bg-surface p-4 sm:p-5';

export default function StudentMissionOverviewPage() {
  const { missionId } = useParams();
  const datasets = useMissionDatasets(missionId);
  const mission = studentMissions.find(item => item.id === missionId);

  if (!mission) {
    return (
      <section aria-label="미션을 찾을 수 없음" className={`${cardClass} space-y-4`}>
        <p className="text-sm text-muted">해당 실습 미션을 찾을 수 없습니다.</p>
        <Link to="/student/missions" className={secondaryButtonClass}>
          목록으로
        </Link>
      </section>
    );
  }

  const status = missionStatuses[mission.status];
  const overview = getMissionOverview(mission);
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);
  const deadline = canPractice ? getMissionDeadline(mission.dueDate) : null;

  return (
    <section aria-labelledby="mission-overview-title" className="space-y-5">
      <h1 id="mission-overview-title" className="sr-only">
        미션 개요
      </h1>

      <section aria-labelledby="mission-title" className={cardClass}>
        <div className="mb-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-muted">{mission.category}</span>
          <div className="flex shrink-0 items-center gap-2">
            <span
              title={status.description}
              className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${status.badgeClassName}`}
            >
              {status.label}
            </span>
            {deadline && (
              <span
                aria-label={deadline.description}
                className="rounded-lg bg-soft-blue px-2 py-1 font-semibold text-primary tabular-nums"
              >
                {deadline.label.replaceAll(' ', '')}
              </span>
            )}
          </div>
        </div>
        <h2
          id="mission-title"
          className="text-xl leading-snug font-bold break-keep text-text sm:text-2xl"
        >
          {mission.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">{mission.description}</p>
        <section
          aria-labelledby="mission-background-title"
          className="mt-5 border-t border-border pt-5"
        >
          <h2 id="mission-background-title" className="text-sm font-semibold text-text">
            실습 배경 및 역할
          </h2>
          <p className="mt-3 text-sm leading-6 break-keep text-pretty text-muted">
            {overview.background.split(/(?<=[.!?])\s+/).map(sentence => (
              <span key={sentence} className="block">
                {sentence}
              </span>
            ))}
          </p>
          <div className="mt-5 grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
            {[
              {
                title: '미션 정보',
                rows: [
                  ['담당 교수자', mission.professor],
                  [
                    '제출 기한',
                    <time key="due-date" dateTime={mission.dueDate}>
                      {mission.dueDate.replaceAll('-', '.')}
                    </time>,
                  ],
                  ['활용 데이터셋', `${datasets.length}개`],
                  ['실습 단계', `총 ${mission.totalSteps}단계`],
                ],
              },
              {
                title: '수행 역할 정보',
                rows: [
                  ['소속 기관', overview.institution],
                  ['담당 부서', overview.department],
                  ['수행 역할', overview.role],
                ],
              },
            ].map((group, index) => (
              <section
                key={group.title}
                aria-label={group.title}
                className={index === 0 ? 'pb-5 md:pr-6 md:pb-0' : 'pt-5 md:pt-0 md:pl-6'}
              >
                <h3 className="text-sm font-semibold text-text">{group.title}</h3>
                <dl className="mt-4 space-y-3 text-sm">
                  {group.rows.map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-muted">{label}</dt>
                      <dd className="text-right break-keep text-text">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </section>
      </section>

      <section aria-labelledby="mission-goals-title" className={cardClass}>
        <header className="border-b border-border pb-3">
          <h2 id="mission-goals-title" className="text-sm font-semibold text-text">
            실습 수행 목표
          </h2>
        </header>
        <ol className="mt-1 divide-y divide-border text-sm leading-6">
          {overview.goals.map((goal, index) => (
            <li key={goal} className="flex items-start gap-3 py-3 last:pb-0">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-xs font-medium text-primary tabular-nums"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 break-keep">{goal}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="mission-instructions-title" className={cardClass}>
        <h2
          id="mission-instructions-title"
          className="border-b border-border pb-3 text-sm font-semibold"
        >
          세부 수행 안내
        </h2>
        <ol className="mt-1 divide-y divide-border">
          {overview.instructions.map(item => (
            <li key={item.title} className="py-3 last:pb-0">
              <h3 className="text-sm font-medium text-text">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 break-keep text-pretty text-muted">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <MissionOverviewDatasets key={mission.id} mission={mission} />

      <section aria-labelledby="mission-deliverables-title" className={cardClass}>
        <header className="border-b border-border pb-3">
          <h2 id="mission-deliverables-title" className="text-sm font-semibold text-text">
            최종 제출 결과물
          </h2>
        </header>
        <ul className="mt-1 divide-y divide-border text-sm leading-6">
          {overview.deliverables.map(item => (
            <li key={item.title} className="flex items-start gap-3 py-3 last:pb-0">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-background text-muted">
                <FileText size={15} aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-x-6 gap-y-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                <p className="text-text">{item.title}</p>
                <p className="text-xs leading-5 text-muted sm:text-right">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <PageActionBar label="미션 개요 작업">
        <div className="flex w-full items-center justify-between gap-3">
          <Link to="/student/missions" className={secondaryButtonClass}>
            목록으로
          </Link>
          {canPractice && (
            <Link
              to={`/student/missions/${encodeURIComponent(mission.id)}/dataset`}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue hover:text-surface"
            >
              데이터 선택으로 이동
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </PageActionBar>
    </section>
  );
}
