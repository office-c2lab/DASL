import { ArrowLeft, ClipboardList } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { toast } from 'sonner';
import { missionSteps } from '../pages/student/missions/studentMissionData';

export default function StudentMissionSidebar({ mission }) {
  const progress = Math.round((mission.completedSteps / mission.totalSteps) * 100);

  return (
    <nav aria-label="현재 미션 실습 메뉴" className="sidebar-nav flex flex-col gap-3 px-4">
      <Link
        to="/student/missions"
        title="실습 미션 목록"
        aria-label="실습 미션 목록으로 돌아가기"
        className="sidebar-item flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs text-muted hover:bg-background hover:text-primary"
      >
        <ArrowLeft size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">실습 미션 목록</span>
      </Link>

      <section
        aria-label="현재 실습 미션"
        className="sidebar-label border-b border-border px-1 pb-5"
      >
        <p className="text-xs text-muted">현재 실습 미션</p>
        <h2 className="mt-2 text-sm leading-5 font-semibold break-keep text-text">
          {mission.title}
        </h2>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">실습 진행률</span>
          <strong
            className={`font-semibold tabular-nums ${progress > 0 ? 'text-primary' : 'text-text'}`}
          >
            {progress}%
          </strong>
        </div>
        <div
          role="progressbar"
          aria-label="현재 미션 실습 진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={`${mission.totalSteps}단계 중 ${mission.completedSteps}단계 완료`}
          className="mt-2 h-1 overflow-hidden rounded-full bg-background"
        >
          <div style={{ width: `${progress}%` }} className="h-full rounded-full bg-primary" />
        </div>
        <p className="mt-2 text-xs text-muted tabular-nums">
          {mission.completedSteps} / {mission.totalSteps} 단계 완료
        </p>
      </section>

      <NavLink
        to={`/student/missions/${encodeURIComponent(mission.id)}/overview`}
        end
        title="미션 개요"
        aria-label="미션 개요"
        className={({ isActive }) =>
          `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
        }
      >
        <ClipboardList size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">미션 개요</span>
      </NavLink>

      <div>
        <p className="sidebar-label mb-2 px-1 text-xs text-muted">실습 단계</p>
        <ol className="flex flex-col gap-1">
          {missionSteps.map((step, index) => {
            const label = `${index + 1}단계 ${step}${index < mission.completedSteps ? ', 완료' : ''}`;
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
                {index === 0 ? (
                  <NavLink
                    to={`/student/missions/${encodeURIComponent(mission.id)}/dataset`}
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
