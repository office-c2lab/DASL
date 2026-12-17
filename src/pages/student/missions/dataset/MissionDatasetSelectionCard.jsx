import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';

export default function MissionDatasetSelectionCard({
  dataset,
  id,
  name,
  type = 'radio',
  selected,
  selectable,
  showSelection = true,
  unavailable = false,
  status,
  statusClassName,
  statusLabel,
  statusReason,
  onSelect,
  onPreview,
}) {
  return (
    <article
      className={`
        relative grid min-h-[130px] items-center
        ${
          showSelection
            ? 'grid-cols-[1.25rem_minmax(0,1fr)] sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]'
            : 'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto]'
        }
        gap-x-3 gap-y-3
        rounded-xl border bg-surface p-4 sm:p-5
        transition-colors duration-150
        motion-reduce:transition-none
        ${selected ? 'border-primary' : 'border-border'}
        ${selectable ? 'hover:bg-background' : ''}
      `}
    >
      {showSelection && selectable && (
        <label
          htmlFor={id}
          className="absolute inset-0 z-10 cursor-pointer rounded-xl"
        >
          <span className="sr-only">
            {dataset.name} 선택
          </span>
        </label>
      )}

      {showSelection && (
        <SelectionCheckbox
          type={type}
          id={id}
          name={name}
          value={dataset.id}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description`}
          checked={selected}
          disabled={!selectable}
          onChange={event => onSelect(event.target.checked)}
          className="z-20 col-start-1 row-start-1"
        />
      )}

      <div
        className={`
          ${showSelection ? 'col-start-2' : 'col-start-1'}
          row-start-1 min-w-0
        `}
      >
        <span
          id={`${id}-title`}
          className={`
            block text-m leading-5 font-semibold break-words
            ${unavailable ? 'text-disabled' : 'text-text'}
          `}
        >
          {dataset.name}
        </span>

        <span
          id={`${id}-description`}
          className="mt-1 block text-sm leading-5 break-keep text-muted"
        >
          {dataset.description}
        </span>
      </div>

      <div
        className={`
          ${showSelection ? 'col-start-2' : 'col-start-1'}
          ${showSelection ? 'sm:col-start-3' : 'sm:col-start-2'}
          flex items-center justify-end
          sm:row-start-1 sm:pl-3
        `}
      >
        <button
          type="button"
          onClick={onPreview}
          aria-label={`${dataset.name} 미리보기`}
          aria-haspopup="dialog"
          className="relative z-20 ml-auto inline-flex h-8 min-w-20 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-3 text-sm text-muted transition-colors hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          미리보기
        </button>
      </div>
    </article>
  );
}