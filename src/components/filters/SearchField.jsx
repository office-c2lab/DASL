import { useId } from 'react';
import { Search } from 'lucide-react';

export default function SearchField({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  compact = false,
}) {
  const id = useId();

  return (
    <div className="min-w-0 flex-1 sm:min-w-40">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="search"
          value={value}
          onChange={event => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={`${compact ? 'h-9 pr-9 pl-3' : 'h-12 pr-11 pl-4'} w-full rounded-lg border border-border bg-surface text-sm text-text transition-colors placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-disabled [&::-webkit-search-cancel-button]:appearance-none`}
        />
        <Search
          size={16}
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-disabled ${compact ? 'right-3' : 'right-4'}`}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
