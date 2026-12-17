import Tooltip from '../components/tooltip/Tooltip';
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
import { ArrowLeft, ClipboardList, Database } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { savePracticeBeforeNavigation } from '../services/studentPracticeCheckpoint';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';

export default function StudentMissionSidebar({ mission }) {
  const { pathname } = useLocation();
  const stagePath = pathname.split('/').slice(4).join('/');
  const current = stagePath.startsWith('rounds') ? 'overview' : stagePath || 'overview';
  const saveBeforeMove = event => savePracticeBeforeNavigation(event, mission.id, current);
  const overview = getStudentMissionDestination(mission.id, 'overview');
  const dataset = getStudentMissionDestination(mission.id, 'dataset');
  const list = getStudentMissionDestination(mission.id, 'list');
  const view = useStudentPracticeView();
  const preprocessingAccess = useMissionPreprocessingAccess(mission.id);
  const profilingAccess = useMissionProfilingAccess(mission.id);
  const governanceAccess = useMissionGovernanceAccess(mission.id);
  const analysisAccess = useMissionAnalysisAccess(mission.id);
  const visualizationAccess = useMissionVisualizationAccess(mission.id);
  const submissionAccess = useMissionSubmissionAccess(mission.id);
  return (
    <nav aria-label="현재 미션 실습 메뉴" className="sidebar-nav flex flex-col gap-3 px-4">
      <Tooltip
        as={Link}
        to={list.to}
        onClick={saveBeforeMove}
        content={list.label}
        collapsedOnly
        placement="right"
        aria-label="실습 미션 목록으로 돌아가기"
        className="sidebar-item flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-background hover:text-primary"
      >
        <ArrowLeft size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">{list.label}</span>
      </Tooltip>

      <section
        aria-label="현재 실습 미션"
        className="sidebar-label border-b border-border px-1 pb-5"
      >
        <p className="text-xs text-muted">현재 실습 미션</p>
        <h2 className="mt-2 text-sm leading-5 font-semibold break-keep text-text">
          {mission.title}
        </h2>
      </section>

      <Tooltip
        as={NavLink}
        to={overview.to}
        onClick={saveBeforeMove}
        end
        content={overview.label}
        collapsedOnly
        placement="right"
        aria-label={overview.label}
        className={({ isActive }) =>
          `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
        }
      >
        <ClipboardList size={16} className="shrink-0" aria-hidden="true" />
        <span className="sidebar-label whitespace-nowrap">{overview.label}</span>
      </Tooltip>

      <div>
        <p className="sidebar-label mb-2 px-1 text-xs text-muted">실습 단계</p>
        <Tooltip
          as={NavLink}
          to={dataset.to}
          onClick={saveBeforeMove}
          end
          content={dataset.label}
          collapsedOnly
          placement="right"
          aria-label={dataset.label}
          className={({ isActive }) =>
            `sidebar-item flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
          }
        >
          <Database size={16} className="shrink-0" aria-hidden="true" />
          <span className="sidebar-label whitespace-nowrap">{dataset.label}</span>
        </Tooltip>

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
                  <Tooltip
                    as="button"
                    type="button"
                    disabled
                    content={access.reason}
                    placement="right"
                    aria-label={`${label}: ${access.reason}`}
                    className={`${itemClass} cursor-not-allowed text-disabled`}
                  >
                    {content}
                  </Tooltip>
                ) : (
                  <Tooltip
                    as={NavLink}
                    to={page.to}
                    onClick={saveBeforeMove}
                    end
                    content={label}
                    collapsedOnly
                    placement="right"
                    aria-label={label}
                    className={({ isActive }) =>
                      `${itemClass} ${isActive ? 'bg-soft-blue font-medium text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-primary'}`
                    }
                  >
                    {content}
                  </Tooltip>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
