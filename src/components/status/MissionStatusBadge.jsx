import Tooltip from '../tooltip/Tooltip';
import { missionStatusStyles } from './missionStatusStyles';

export default function MissionStatusBadge({ status, description }) {
  const state = missionStatusStyles[status];
  if (!state) return null;
  return (
    <Tooltip
      as="span"
      content={description}
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${state.badgeClassName}`}
    >
      {state.label}
      {description && <span className="sr-only">: {description}</span>}
    </Tooltip>
  );
}
