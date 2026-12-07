import useMissionPreprocessingAccess from '../hooks/useMissionPreprocessingAccess';
import { getStudentMissionDestination } from '../routes/studentMissionNavigation';
import useMissionGovernanceAccess from '../hooks/useMissionGovernanceAccess';
import { ArrowLeft, ClipboardList, Database } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { toast } from 'sonner';
import { missionSteps } from '../pages/student/missions/studentMissionData';

export default function StudentMissionSidebar({ mission }) {
  const overview = getStudentMissionDestination(mission.id, 'overview');
  const dataset = getStudentMissionDestination(mission.id, 'dataset');
  const list = getStudentMissionDestination(mission.id, 'list');
  const preprocessingAccess = useMissionPreprocessingAccess(mission.id);
  const governanceAccess = useMissionGovernanceAccess(mission.id);
  return (
    <nav aria-label="현재 미션 실습 메뉴" className="sidebar-nav flex flex-col gap-3 px-4">
      <Link
        to={list.to}
        title={list.label}
        aria-label="실습 미션 목록으로 돌아가기"
        className="sidebar-item flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs text-muted hover:bg-background hover:text-primary"
      >
        <ArrowLeft size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">{list.label}</span>
      </Link>

      <section
        aria-label="현재 실습 미션"
        className="sidebar-label border-b border-border px-1 pb-5"
      >
        <p className="text-xs text-muted">현재 실습 미션</p>
        <h2 className="mt-2 text-sm leading-5 font-semibold break-keep text-text">
          {mission.title}
        </h2>
      </section>

      <NavLink
        to={overview.to}
        end
        title={overview.label}
        aria-label={overview.label}
        className={({ isActive }) =>
          `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
        }
      >
        <ClipboardList size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">{overview.label}</span>
      </NavLink>

      <div>
        <p className="sidebar-label mb-2 px-1 text-xs text-muted">실습 단계</p>
        <NavLink
          to={dataset.to}
          end
          title={dataset.label}
          aria-label={dataset.label}
          className={({ isActive }) =>
            `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
          }
        >
          <Database size={16} className="shrink-0" aria-hidden="true" />
          <span className="sidebar-label whitespace-nowrap">{dataset.label}</span>
        </NavLink>

        <ol className="mt-1 flex flex-col gap-1">
          {missionSteps.map((step, index) => {
            const label = `${index + 1}단계 ${step}`;
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className="flex size-4 shrink-0 items-center justify-center rounded-full border border-border text-[10px] tabular-nums"
                >
                  {index + 1}
                </span>
                <span className="sidebar-label leading-5">{step}</span>
              </>
            );
            const itemClass =
              'sidebar-item flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs transition-colors';
            return (
              <li key={step}>
                {(index === 1 && !governanceAccess.allowed) ||
                (index === 2 && !preprocessingAccess.allowed) ? (
                  <button
                    type="button"
                    disabled
                    title={index === 1 ? governanceAccess.reason : preprocessingAccess.reason}
                    aria-label={`${label}: ${index === 1 ? governanceAccess.reason : preprocessingAccess.reason}`}
                    className={`${itemClass} cursor-not-allowed text-disabled`}
                  >
                    {content}
                  </button>
                ) : index < 3 ? (
                  <NavLink
                    to={
                      getStudentMissionDestination(
                        mission.id,
                        ['profiling', 'governance', 'preprocessing'][index]
                      ).to
                    }
                    end
                    title={label}
                    aria-label={label}
                    className={({ isActive }) =>
                      `${itemClass} ${isActive ? 'bg-soft-blue font-medium text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-primary'}`
                    }
                  >
                    {content}
                  </NavLink>
                ) : (
                  <button
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => toast.info(`${step} 화면은 준비 중입니다.`)}
                    className={`${itemClass} cursor-pointer text-muted hover:bg-background hover:text-primary`}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
