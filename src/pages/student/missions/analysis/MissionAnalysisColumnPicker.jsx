import { Check, Plus } from 'lucide-react';

export default function MissionAnalysisColumnPicker({ label, options, value, onChange, disabled }) {
  const selected = new Set(value);
  const selectedCount = options.filter(column => selected.has(column)).length;
  const allSelected = options.length > 0 && selectedCount === options.length;
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-text">{label}</p>
          <p className="text-sm text-muted">필요한 컬럼을 선택해 주세요.</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(allSelected ? [] : [...options])}
          disabled={disabled || !options.length}
          className="shrink-0 cursor-pointer rounded-sm text-sm text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          {allSelected ? '전체 해제' : '전체 선택'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map(column => (
          <button
            key={column}
            type="button"
            aria-pressed={selected.has(column)}
            disabled={disabled}
            onClick={() =>
              onChange(
                selected.has(column) ? value.filter(item => item !== column) : [...value, column]
              )
            }
            className={`inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${selected.has(column) ? 'border-primary/30 bg-soft-blue text-primary' : 'border-transparent bg-background text-muted hover:border-border hover:text-text'}`}
          >
            <span className="min-w-0 break-words">{column}</span>
            {selected.has(column) ? (
              <Check size={13} className="shrink-0" aria-hidden="true" />
            ) : (
              <Plus size={13} className="shrink-0 text-disabled" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {options.length}개 중 {selectedCount}개 선택
      </p>
    </fieldset>
  );
}
