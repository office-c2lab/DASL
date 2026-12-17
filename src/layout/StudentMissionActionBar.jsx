import Tooltip from '../components/tooltip/Tooltip';
import { Link } from 'react-router-dom';
import { secondaryButtonClass } from '../components/buttons/buttonStyles';
import { getStudentMissionDestination } from '../routes/studentMissionNavigation';
import PageActionBar from './PageActionBar';
import { savePracticeBeforeNavigation } from '../services/studentPracticeCheckpoint';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';

export default function StudentMissionActionBar({
  missionId,
  current,
  previous,
  next,
  nextDisabled = false,
  nextDisabledReason,
  reserveClassName,
  summary,
  children,
}) {
  const readOnly = Boolean(useStudentPracticeView()?.readOnly);
  const page = getStudentMissionDestination(missionId, current);
  const back = previous && getStudentMissionDestination(missionId, previous);
  const forward = next && getStudentMissionDestination(missionId, next);
  const primaryClass =
    'inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-4 py-2 text-center text-sm font-semibold text-surface transition-colors hover:bg-deep-blue hover:text-surface disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled';

  return (
    <PageActionBar label={`${page.label} 작업`} reserveClassName={reserveClassName} fullWidth>
      {summary ? (
        <div className="mr-auto flex flex-wrap items-center gap-4">
          {back && (
            <Link
              to={back.to}
              className={secondaryButtonClass}
              onClick={event => savePracticeBeforeNavigation(event, missionId, current)}
            >
              이전단계
            </Link>
          )}
          <p aria-live="polite" aria-atomic="true" className="text-xs text-muted">
            {summary}
          </p>
        </div>
      ) : (
        back && (
          <Link
            to={back.to}
            className={`${secondaryButtonClass} mr-auto`}
            onClick={event => savePracticeBeforeNavigation(event, missionId, current)}
          >
            이전단계
          </Link>
        )
      )}
      {forward &&
        (nextDisabled && !readOnly ? (
          <Tooltip
            as="button"
            type="button"
            disabled
            content={nextDisabledReason}
            className={primaryClass}
          >
            다음단계
          </Tooltip>
        ) : (
          <Link
            to={forward.to}
            className={primaryClass}
            onClick={event => savePracticeBeforeNavigation(event, missionId, current)}
          >
            다음단계
          </Link>
        ))}
      {children}
    </PageActionBar>
  );
}
