import Tooltip from '../tooltip/Tooltip';
import { useContext } from 'react';
import { MissionToolsContext, useMissionToolTrigger } from '../assistant/missionToolsContext';
import { getReviewTriggerLabel } from './reviewUiState';

export default function ReviewTriggerButton({
  panelId,
  expanded = false,
  completed = false,
  started = false,
  readOnly = false,
  initialLabel,
  disabled = false,
  disabledReason,
  onClick,
  children,
}) {
  const tools = useContext(MissionToolsContext);
  useMissionToolTrigger({ onClick, disabled, disabledReason, expanded });
  // The tools rail owns review entry when this page uses the shared workspace.
  if (tools) return null;
  return (
    <Tooltip
      as="button"
      id={`${panelId}-trigger`}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={panelId}
      disabled={disabled}
      content={disabledReason || undefined}
      onClick={onClick}
      className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-disabled ${completed || readOnly ? 'border border-border bg-surface text-primary hover:bg-soft-blue' : 'bg-primary text-surface hover:bg-deep-blue'}`}
    >
      {children ?? getReviewTriggerLabel({ completed, started, readOnly, initialLabel })}
    </Tooltip>
  );
}
