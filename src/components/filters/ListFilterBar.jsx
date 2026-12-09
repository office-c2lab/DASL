import { Info, Plus, RotateCcw } from 'lucide-react';
import SearchField from './SearchField';

const buttonClass =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold whitespace-nowrap text-surface transition-colors hover:bg-deep-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60';

// Search text is controlled separately from the applied query, as in ondam_ai.
export default function ListFilterBar({
  value,
  onValueChange,
  onSearch,
  onReset,
  searchLabel = '항목 검색',
  showSearchLabel = true,
  placeholder = '검색어를 입력해 주세요.',
  categories = [],
  activeCategory,
  onCategoryChange,
  hint,
  onAdd,
  addLabel = '새 항목 추가',
  addIcon: AddIcon = Plus,
  disabled = false,
  filters,
  compact = false,
}) {
  const actionButtonClass = `${buttonClass} ${compact ? 'h-9' : 'h-12'}`;
  function handleSubmit(event) {
    event.preventDefault();
    onSearch(value.trim());
  }

  function handleReset() {
    onValueChange('');
    onReset();
  }

  return (
    <section aria-label="목록 필터" className="flex min-w-0 flex-col gap-4">
      {(categories.length > 0 || hint) && (
        <div className="flex min-w-0 flex-col gap-2 border-b border-border lg:flex-row lg:items-end lg:justify-between">
          {categories.length > 0 && (
            <nav aria-label="목록 분류" className="min-w-0 overflow-x-auto">
              <div className="flex h-12 min-w-max items-end gap-7">
                {categories.map(category => (
                  <button
                    key={category.key}
                    type="button"
                    onClick={() => onCategoryChange(category.key)}
                    disabled={disabled}
                    aria-pressed={category.key === activeCategory}
                    className={`relative flex h-12 min-w-16 cursor-pointer items-center justify-center px-1 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${category.key === activeCategory ? 'text-primary' : 'text-muted hover:text-primary'}`}
                  >
                    {category.label}
                    {category.key === activeCategory && (
                      <span
                        className="absolute right-0 bottom-0 left-0 h-0.5 bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            </nav>
          )}
          {hint && (
            <p className="flex items-center gap-2 pb-3 text-sm text-muted">
              <Info size={16} className="shrink-0" aria-hidden="true" />
              {hint}
            </p>
          )}
        </div>
      )}

      <div
        className={`grid gap-4 ${onAdd ? 'lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end' : ''}`}
      >
        <form onSubmit={handleSubmit} role="search" aria-label={searchLabel} className="min-w-0">
          {showSearchLabel && (
            <p className="mb-1.5 text-xs font-semibold text-text" aria-hidden="true">
              {searchLabel}
            </p>
          )}
          <div
            className={
              compact
                ? 'flex flex-wrap items-center gap-2'
                : 'flex flex-col gap-3 sm:flex-row sm:flex-wrap'
            }
          >
            {filters}
            <SearchField
              label={searchLabel}
              value={value}
              onChange={onValueChange}
              placeholder={placeholder}
              disabled={disabled}
              compact={compact}
            />
            <button type="submit" disabled={disabled} className={`${actionButtonClass} min-w-18`}>
              검색
            </button>
            <div className="group relative inline-flex shrink-0">
              <button
                type="button"
                onClick={handleReset}
                disabled={disabled}
                aria-label="초기화"
                className={`inline-flex cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-primary transition-colors hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${compact ? 'size-9' : 'size-12'}`}
              >
                <RotateCcw size={18} aria-hidden="true" />
              </button>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-full left-1/2 z-40 mt-2 -translate-x-1/2 rounded-lg bg-navy px-2.5 py-1.5 text-xs whitespace-nowrap text-surface opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
              >
                초기화
              </span>
            </div>
          </div>
        </form>
        {onAdd && (
          <button type="button" onClick={onAdd} disabled={disabled} className={actionButtonClass}>
            {AddIcon && <AddIcon size={16} aria-hidden="true" />}
            {addLabel}
          </button>
        )}
      </div>
    </section>
  );
}
