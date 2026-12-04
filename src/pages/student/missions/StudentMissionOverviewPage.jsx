import { Link, useParams } from 'react-router-dom';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  getSelectedDatasetIds,
  useStudentMissionStore,
} from '../../../stores/useStudentMissionStore';
import { getMissionDeadline } from './missionDeadline';
import { getDatasetProgress } from './missionProgress';
import { studentMissions, missionStatuses } from './studentMissionData';
import { getMissionOverview } from './studentMissionOverviewData';
import MissionOverviewDatasets from './MissionOverviewDatasets';
import useMissionDatasets from '../../../hooks/useMissionDatasets';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7';
const headingClass = 'text-base font-semibold text-text sm:text-lg';
const actionClass =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue hover:text-surface';

function MissionInfoCard({ title, rows }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-sm font-semibold text-text">{title}</h2>
      <dl className="mt-3 divide-y divide-border text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-3 last:pb-0">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 text-right font-medium break-keep text-text">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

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
  return <p className="mt-5 text-sm leading-7 break-keep text-pretty text-muted">{fragments}</p>;
}

export default function StudentMissionOverviewPage() {
  const { missionId } = useParams();
  const datasets = useMissionDatasets(missionId);
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const selection = useStudentMissionStore(
    state => state.datasetSelections[studentId]?.[missionId]
  );
  const profilingRuns = useStudentMissionStore(state => state.profilingRuns);
  const profilingReviews = useStudentMissionStore(state => state.profilingReviews);
  const qualityIssues = useStudentMissionStore(state => state.qualityIssues);
  const governanceReviews = useStudentMissionStore(state => state.governanceReviews);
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
  const deadline = canPractice ? getMissionDeadline(mission.dueDate) : null;
  const selected = datasets.find(dataset => getSelectedDatasetIds(selection).includes(dataset.id));
  const completedSteps = canPractice
    ? selected
      ? getDatasetProgress(selected, studentId, mission.id, {
          profilingRuns,
          profilingReviews,
          qualityIssues,
          governanceReviews,
        }).completedSteps
      : 0
    : Math.min(mission.completedSteps, mission.totalSteps);
  const datasetPath = `/student/missions/${encodeURIComponent(mission.id)}/dataset`;

  return (
    <section aria-labelledby="mission-overview-title" className="space-y-7 sm:space-y-8">
      <div>
        <nav
          aria-label="미션 경로"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted"
        >
          <Link to="/student/missions" className="text-muted hover:text-primary">
            실습 미션 목록
          </Link>
          <span aria-hidden="true" className="text-disabled">
            /
          </span>
          <span>{mission.category}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1
            id="mission-overview-title"
            className="text-2xl leading-snug font-bold tracking-tight break-keep text-text sm:text-3xl"
          >
            {mission.title}
          </h1>
          <span
            title={status.description}
            className={`inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${status.badgeClassName}`}
          >
            {status.label}
          </span>
        </div>
        <p className="mt-3 text-sm leading-7 break-keep text-muted sm:text-base">
          {mission.description}
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-5">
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
            <ul className="mt-4 divide-y divide-border text-sm leading-6 text-muted">
              {overview.goals.map(goal => (
                <li key={goal} className="py-4 last:pb-0">
                  <span className="break-keep">{goal}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="mission-instructions-title" className={cardClass}>
            <h2 id="mission-instructions-title" className={headingClass}>
              세부 수행 안내
            </h2>
            <ol className="mt-2 divide-y divide-border">
              {overview.instructions.map(item => (
                <li key={item.title} className="py-5 last:pb-0">
                  <h3 className="text-sm font-semibold text-text">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 break-keep text-pretty text-muted">
                    {item.description}
                  </p>
                  {item.analysisScope && (
                    <div className="mt-4 rounded-xl bg-background p-4">
                      <p className="text-xs font-semibold text-text">분석 범위</p>
                      <dl className="mt-3 space-y-2 text-xs leading-5">
                        {item.analysisScope.map(scope => (
                          <div key={scope.label} className="flex flex-wrap gap-x-4 gap-y-1">
                            <dt className="w-24 shrink-0 text-muted">{scope.label}</dt>
                            <dd className="min-w-0 flex-1 basis-40 break-keep text-text">
                              {scope.description}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <MissionOverviewDatasets datasets={datasets} />

          <section aria-labelledby="mission-deliverables-title" className={cardClass}>
            <h2 id="mission-deliverables-title" className={headingClass}>
              최종 제출 결과물{' '}
              <span className="ml-1 text-sm font-normal text-disabled">
                {overview.deliverables.length}
              </span>
            </h2>
            <ul className="mt-4 divide-y divide-border text-sm leading-6">
              {overview.deliverables.map(item => (
                <li
                  key={item.title}
                  className="flex flex-col justify-between gap-x-6 gap-y-1 py-4 last:pb-0 sm:flex-row sm:items-baseline"
                >
                  <p className="min-w-0 font-medium break-keep text-text">{item.title}</p>
                  <p className="text-xs leading-6 break-keep text-muted sm:text-right">
                    {item.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside aria-label="미션 요약" className="min-w-0 space-y-4 xl:sticky xl:top-8">
          <section
            aria-label="제출 마감 및 진행 현황"
            className="rounded-2xl bg-primary p-5 text-surface"
          >
            <p className="text-xs font-medium text-surface/80">
              {canPractice ? '제출 마감까지' : '실습 상태'}
            </p>
            <p
              aria-label={deadline?.description}
              className="mt-3 text-4xl font-bold tracking-tight tabular-nums"
            >
              {deadline ? deadline.label.replaceAll(' ', '') : status.label}
            </p>
            <p className="mt-2 text-sm text-surface/80">
              <time dateTime={mission.dueDate}>{mission.dueDate.replaceAll('-', '.')}</time> 마감
            </p>
            <div className="mt-5 border-t border-surface/25 pt-4">
              <div className="flex items-center justify-between gap-3 text-sm font-medium">
                <span>진행도</span>
                <span className="tabular-nums">
                  {completedSteps} / {mission.totalSteps}단계
                </span>
              </div>
            </div>
          </section>
          <MissionInfoCard
            title="미션 정보"
            rows={[
              ['담당 교수자', mission.professor],
              [
                '제출 기한',
                <time key="due-date" dateTime={mission.dueDate}>
                  {mission.dueDate.replaceAll('-', '.')}
                </time>,
              ],
              ['활용 데이터셋', `${datasets.length}개`],
              ['실습 단계', `총 ${mission.totalSteps}단계`],
            ]}
          />
          <MissionInfoCard
            title="수행 역할 정보"
            rows={[
              ['소속 기관', overview.institution],
              ['담당 부서', overview.department],
              ['수행 역할', overview.role],
            ]}
          />
        </aside>
      </div>

      <PageActionBar label="미션 개요 작업">
        <div className="flex w-full items-center justify-between gap-3">
          <Link to="/student/missions" className={secondaryButtonClass}>
            목록으로
          </Link>
          {canPractice && (
            <Link to={datasetPath} className={actionClass}>
              데이터 선택으로 이동
            </Link>
          )}
        </div>
      </PageActionBar>
    </section>
  );
}
