import { useId, useState } from 'react';

export default function MissionGovernanceUsageBadge({ blocked, message, optionLabel }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const label = blocked ? '제한' : '조건부';

  return (
    <span
      className="inline-flex shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`${optionLabel} ${label} 사유`}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={event => {
          if (event.key === 'Escape' && open) {
            event.stopPropagation();
            setOpen(false);
          }
        }}
        className={`cursor-help rounded-md px-1.5 py-0.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-primary ${blocked ? 'bg-background text-muted' : 'bg-soft-blue text-primary'}`}
      >
        {label}
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute inset-x-0 bottom-full z-30 pb-2"
        >
          <span className="block rounded-lg border border-border bg-navy px-3 py-2 text-xs leading-5 font-normal break-keep text-surface shadow-lg shadow-navy/10">
            {message}
          </span>
        </span>
      )}
    </span>
  );
}
