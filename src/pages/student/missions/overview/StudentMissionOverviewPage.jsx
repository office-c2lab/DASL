import { Link, useParams } from 'react-router-dom';
import { ShieldCheck, History, LayoutDashboard, FileText } from 'lucide-react';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import StudentMissionActionBar from '../../../../layout/StudentMissionActionBar';
import { missionStatuses } from '../shared/studentMissionData';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { getMissionOverview } from './studentMissionOverviewData';
import MissionOverviewDatasets from './MissionOverviewDatasets';
import useMissionDatasets from '../../../../hooks/useMissionDatasets';

const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-7';
const headingClass = 'text-base font-semibold text-text sm:text-lg';
const deliverableIcons = {
  '데이터 품질 및 보안성 판단 결과': ShieldCheck,
  '분석 조건 및 수행 내역': History,
  '사용자 정의 대시보드': LayoutDashboard,
  '최종 분석 보고서': FileText,
};

function MissionInfoCard({ title, rows }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-base font-semibold text-text">{title}</h2>
      <dl className="mt-4 divide-y divide-border text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-3 py-3.5 first:pt-0 last:pb-0"
          >
            <dt className="text-xs leading-6 text-muted">{label}</dt>
            <dd className="min-w-0 font-medium leading-6 break-words text-text">{value}</dd>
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
  return (
    <p className="mt-4 max-w-prose text-[15px] leading-8 break-keep text-pretty text-text">
      {fragments}
    </p>
  );
}

export default function StudentMissionOverviewPage() {
  const { missionId } = useParams();
  const datasets = useMissionDatasets(missionId);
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
  const goalInstructions = [
    overview.instructions[0],
    { description: '데이터의 민감도를 분류하고 보안 정책에 따라 활용 가능한 범위를 판단하세요.' },
    ...overview.instructions.slice(1),
  ];
  const canPractice = ['notStarted', 'inProgress'].includes(mission.status);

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
        </div>
        <p className="mt-3 max-w-3xl text-[15px] leading-7 break-keep text-pretty text-muted sm:text-base">
          {mission.description}
        </p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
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
            <ol className="mt-5 divide-y divide-border">
              {overview.goals.map((goal, index) => {
                const instruction = goalInstructions[index];
                return (
                  <li key={goal} className="flex items-start gap-4 py-6 first:pt-0 last:pb-0">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-xs font-semibold tracking-wide text-primary tabular-nums"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 pt-1">
                      <h3 className="text-[15px] font-semibold leading-6 break-keep text-text">
                        {goal}
                      </h3>
                      {instruction?.description && (
                        <p className="mt-2 max-w-prose text-[15px] leading-7 break-keep text-pretty text-muted">
                          {instruction.description}
                        </p>
                      )}
                      {instruction?.analysisScope && (
                        <dl className="mt-4 space-y-3 rounded-lg bg-background p-4 text-sm leading-6">
                          {instruction.analysisScope.map(scope => (
                            <div key={scope.label} className="flex flex-wrap gap-x-4 gap-y-1">
                              <dt className="shrink-0 font-medium text-muted">{scope.label}</dt>
                              <dd className="min-w-0 flex-1 basis-40 break-keep text-text">
                                {scope.description}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <MissionOverviewDatasets datasets={datasets} />

          <section aria-labelledby="mission-deliverables-title" className={cardClass}>
            <h2 id="mission-deliverables-title" className={headingClass}>
              최종 제출 결과물
            </h2>
            <ul className="mt-5 divide-y divide-border text-sm leading-6">
              {overview.deliverables.map(item => {
                const Icon = deliverableIcons[item.title] ?? FileText;
                return (
                  <li key={item.title} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-primary">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 pt-1">
                      <p className="text-[15px] font-medium leading-6 break-keep text-text">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm leading-6 break-keep text-muted">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside aria-label="미션 요약" className="min-w-0 space-y-4 xl:sticky xl:top-8">
          <section aria-label="실습 진행 현황" className="rounded-2xl bg-primary p-5 text-surface">
            <p className="text-xs font-medium text-surface/80">실습 상태</p>
            <p className="mt-3 text-4xl font-bold tracking-tight">{status.label}</p>
            <div className="mt-5 border-t border-surface/25 pt-4">
              <div className="flex items-center justify-between gap-3 text-sm font-medium">
                <span>진행도</span>
                <span className="tabular-nums">
                  {mission.completedSteps} / {mission.totalSteps}단계
                </span>
              </div>
            </div>
          </section>
          <MissionInfoCard
            title="미션 정보"
            rows={[
              ['담당 교수자', mission.professor],
              ['소속 기관', overview.institution],
              ['담당 부서', overview.department],
              ['수행 역할', overview.role],
            ]}
          />
        </aside>
      </div>

      <StudentMissionActionBar
        missionId={mission.id}
        current="overview"
        previous="list"
        next={canPractice ? 'dataset' : undefined}
      />
    </section>
  );
}
