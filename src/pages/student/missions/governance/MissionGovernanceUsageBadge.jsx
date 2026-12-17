import Tooltip from '../../../../components/tooltip/Tooltip';

export default function MissionGovernanceUsageBadge({ blocked, message, optionLabel }) {
  const label = blocked ? '제한' : '조건부';

  return (
    <Tooltip
      as="button"
      type="button"
      content={message}
      openOnClick
      aria-label={`${optionLabel} ${label} 사유`}
      className={`cursor-help rounded-md px-1.5 py-0.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-primary ${blocked ? 'bg-background text-muted' : 'bg-soft-blue text-primary'}`}
    >
      {label}
    </Tooltip>
  );
}
