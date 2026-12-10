import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { Trash2 } from 'lucide-react';
import { isStudentGeneratedDataset } from './studentGeneratedDatasets';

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
  onDelete,
}) {
  return (
    <article
      className={`relative grid ${showSelection ? 'grid-cols-[1.25rem_minmax(0,1fr)]' : 'grid-cols-1'} gap-x-3 gap-y-3 rounded-xl border bg-surface p-4 transition-colors duration-150 motion-reduce:transition-none sm:p-5 ${selected ? 'border-primary' : 'border-border'} ${selectable ? 'hover:bg-background' : ''}`}
    >
      {showSelection && selectable && (
        <label htmlFor={id} className="absolute inset-0 z-10 cursor-pointer rounded-xl">
          <span className="sr-only">{dataset.name} 선택</span>
        </label>
      )}
      {showSelection && (
        <SelectionCheckbox
          type={type}
          id={id}
          name={name}
          value={dataset.id}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description${status ? ` ${id}-status` : ''}`}
          checked={selected}
          disabled={!selectable}
          onChange={event => onSelect(event.target.checked)}
          className="z-20 col-start-1 row-start-1"
        />
      )}
      <div className={`${showSelection ? 'col-start-2' : 'col-start-1'} row-start-1 min-w-0`}>
        <span className="flex items-start justify-between gap-3 text-xs leading-5">
          <span className="flex flex-wrap items-center gap-2 text-muted">
            <span className={isStudentGeneratedDataset(dataset) ? 'text-primary' : 'text-muted'}>
              {isStudentGeneratedDataset(dataset) ? '연계 데이터' : '제공 데이터'}
            </span>
            <span>
              {dataset.category} · {dataset.fileFormat}
            </span>
          </span>
          {status && (
            <span
              id={`${id}-status`}
              aria-label={statusLabel}
              title={statusReason || undefined}
              className={`shrink-0 font-semibold tabular-nums ${statusClassName}`}
            >
              {status}
            </span>
          )}
        </span>
        <span
          id={`${id}-title`}
          className={`mt-1 block text-sm leading-6 font-semibold ${unavailable ? 'text-disabled' : 'text-text'}`}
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
        className={`${showSelection ? 'col-start-2' : 'col-start-1'} flex flex-wrap items-center justify-between gap-x-4 gap-y-2`}
      >
        <p className="text-xs leading-5 whitespace-nowrap text-muted tabular-nums">
          {dataset.rowCount.toLocaleString('ko-KR')}행 · {dataset.columnCount}열 · v
          {dataset.version}
        </p>
        <button
          type="button"
          onClick={onPreview}
          aria-label={`${dataset.name} 미리보기`}
          aria-haspopup="dialog"
          className="relative z-20 ml-auto inline-flex h-8 min-w-20 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-3 text-sm text-muted transition-colors hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          미리보기
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`${dataset.name} 삭제`}
            aria-haspopup="dialog"
            className="relative z-20 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
