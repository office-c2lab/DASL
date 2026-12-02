export default function StatusToggle({
  checked,
  onChange,
  label = '상태',
  disabled = false,
  showState = true,
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0 align-middle transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${checked ? 'bg-primary hover:bg-deep-blue' : 'bg-border hover:bg-disabled'}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1 left-1 size-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ease-in-out motion-reduce:transition-none ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
      {showState && (
        <span
          aria-hidden="true"
          className={`text-sm whitespace-nowrap ${checked ? 'text-primary' : 'text-muted'}`}
        >
          {checked ? '활성' : '비활성'}
        </span>
      )}
    </div>
  );
}
