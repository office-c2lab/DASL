import useMissionVisualizationAccess from '../hooks/useMissionVisualizationAccess';
import useMissionProfilingAccess from '../hooks/useMissionProfilingAccess';
import useMissionSubmissionAccess from '../hooks/useMissionSubmissionAccess';
import useMissionPreprocessingAccess from '../hooks/useMissionPreprocessingAccess';
import useMissionAnalysisAccess from '../hooks/useMissionAnalysisAccess';
import {
  getStudentMissionDestination,
  studentMissionStepDestinations,
} from '../routes/studentMissionNavigation';
import useMissionGovernanceAccess from '../hooks/useMissionGovernanceAccess';
import { ArrowLeft, ClipboardList, Database, History } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { savePracticeBeforeNavigation } from '../services/studentPracticeCheckpoint';
import { useAuthStore } from '../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../stores/useMissionAssignmentsStore';
import { getPracticeRoundState } from '../pages/student/missions/rounds/missionRounds';
import { useStudentRoundSelectionStore } from '../stores/useStudentRoundSelectionStore';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';

export default function StudentMissionSidebar({ mission }) {
  const { pathname } = useLocation();
  const stagePath = pathname.split('/').slice(4).join('/');
  const current = stagePath.startsWith('rounds') ? 'rounds' : stagePath || 'overview';
  const saveBeforeMove = event => savePracticeBeforeNavigation(event, mission.id, current);
  const overview = getStudentMissionDestination(mission.id, 'overview');
  const dataset = getStudentMissionDestination(mission.id, 'dataset');
  const list = getStudentMissionDestination(mission.id, 'list');
  const rounds = getStudentMissionDestination(mission.id, 'rounds');
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const data = useMissionAssignmentsStore(state => state.data);
  const round = getPracticeRoundState(data, studentId, mission.id);
  const selected = useStudentRoundSelectionStore(
    state => state.selections[JSON.stringify([studentId, mission.id])]
  );
  const selectedNumber = round.history.some(item => item.number === selected)
    ? selected
    : round.currentNumber;
  const view = useStudentPracticeView();
  const preprocessingAccess = useMissionPreprocessingAccess(mission.id);
  const profilingAccess = useMissionProfilingAccess(mission.id);
  const governanceAccess = useMissionGovernanceAccess(mission.id);
  const analysisAccess = useMissionAnalysisAccess(mission.id);
  const visualizationAccess = useMissionVisualizationAccess(mission.id);
  const submissionAccess = useMissionSubmissionAccess(mission.id);
  return (
    <nav aria-label="현재 미션 실습 메뉴" className="sidebar-nav flex flex-col gap-3 px-4">
      <Link
        to={list.to}
        onClick={saveBeforeMove}
        title={list.label}
        aria-label="실습 미션 목록으로 돌아가기"
        className="sidebar-item flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background hover:text-primary"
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
        to={rounds.to}
        onClick={saveBeforeMove}
        aria-label={`${rounds.label} ${selectedNumber}회차`}
        title={rounds.label}
        className={({ isActive }) =>
          `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
        }
      >
        <History size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">실습 회차</span>
        <span className="sidebar-label ml-auto whitespace-nowrap tabular-nums">
          {selectedNumber}회차
        </span>
      </NavLink>

      <NavLink
        to={overview.to}
        onClick={saveBeforeMove}
        end
        title={overview.label}
        aria-label={overview.label}
        className={({ isActive }) =>
          `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
        }
      >
        <ClipboardList size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">{overview.label}</span>
      </NavLink>
  

      <div>
        <p className="sidebar-label mb-2 px-1 text-xs text-muted">실습 단계</p>
        <NavLink
          to={dataset.to}
          onClick={saveBeforeMove}
          end
          title={dataset.label}
          aria-label={dataset.label}
          className={({ isActive }) =>
            `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
          }
        >
          <Database size={16} className="shrink-0" aria-hidden="true" />
          <span className="sidebar-label whitespace-nowrap">{dataset.label}</span>
        </NavLink>

        <ol className="mt-1 flex flex-col gap-1">
          {studentMissionStepDestinations.map((destination, index) => {
            const page = getStudentMissionDestination(mission.id, destination);
            const step = page.label;
            const access = {
              profiling: profilingAccess,
              governance: governanceAccess,
              preprocessing: preprocessingAccess,
              analysis: analysisAccess,
              visualization: visualizationAccess,
              submission: submissionAccess,
            }[destination];
            const label = `${index + 1}단계 ${step}`;
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-xs tabular-nums"
                >
                  {index + 1}
                </span>
                <span className="sidebar-label leading-5">{step}</span>
              </>
            );
            const itemClass =
              'sidebar-item flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors';
            return (
              <li key={step}>
                {access && !access.allowed && !view?.readOnly ? (
                  <button
                    type="button"
                    disabled
                    title={access.reason}
                    aria-label={`${label}: ${access.reason}`}
                    className={`${itemClass} cursor-not-allowed text-disabled`}
                  >
                    {content}
                  </button>
                ) : (
                  <NavLink
                    to={page.to}
                    onClick={saveBeforeMove}
                    end
                    title={label}
                    aria-label={label}
                    className={({ isActive }) =>
                      `${itemClass} ${isActive ? 'bg-soft-blue font-medium text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-primary'}`
                    }
                  >
                    {content}
                  </NavLink>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
