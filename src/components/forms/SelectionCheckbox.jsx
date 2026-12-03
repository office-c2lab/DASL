import { useEffect, useRef } from 'react';
import { Check, Minus } from 'lucide-react';

// Matches the circular checkbox used by the administrator restore confirmation.
export default function SelectionCheckbox({
  checked = false,
  indeterminate = false,
  className = '',
  type = 'checkbox',
  ...inputProps
}) {
  const inputRef = useRef(null);
  useEffect(() => {
    inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);
  const Icon = indeterminate ? Minus : Check;

  return (
    <span className={`relative inline-flex size-5 shrink-0 ${className}`}>
      <input
        {...inputProps}
        ref={inputRef}
        type={type}
        checked={checked}
        aria-checked={indeterminate ? 'mixed' : checked}
        className="peer absolute inset-0 z-10 m-0 size-5 cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none flex size-5 items-center justify-center rounded-full border peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-60 ${indeterminate ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
      >
        <Icon size={14} className={checked || indeterminate ? 'text-surface' : 'invisible'} />
      </span>
    </span>
  );
}
