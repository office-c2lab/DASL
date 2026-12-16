import { useId } from 'react';

export default function MissionFormField({
  label,
  labelAction,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
  required = true,
  disabled = false,
  hideLabel = false,
  showRequiredIndicator = true,
}) {
  const id = useId();
  const Control = multiline ? 'textarea' : 'input';
  return (
    <div className="min-w-0">
      <div
        className={
          hideLabel ? '' : 'mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2'
        }
      >
        <label
          htmlFor={id}
          className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-text'}
        >
          {label}{' '}
          {required && showRequiredIndicator && (
            <span aria-hidden="true" className="text-primary">
              *
            </span>
          )}
        </label>
        {labelAction}
      </div>
      <Control
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        required={required}
        disabled={disabled}
        rows={multiline ? rows : undefined}
        placeholder={placeholder}
        className={`w-full rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary disabled:opacity-60 ${multiline ? 'resize-y py-3' : 'h-12'}`}
      />
    </div>
  );
}
