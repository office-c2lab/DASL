import { v4 as uuidv4 } from 'uuid';
import { ChevronDown, Plus, X } from 'lucide-react';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisFilterOptions,
  filterNeedsValue,
} from './missionAnalysisConditions';

export default function MissionAnalysisFilters({ target, filters, onChange, disabled }) {
  const visibleFilters = filters.length
    ? filters
    : [{ id: 'initial', column: '', operator: 'eq', value: '' }];
  const patch = (id, change) =>
    onChange(visibleFilters.map(filter => (filter.id === id ? { ...filter, ...change } : filter)));
  return (
    <details className="group min-w-0 border-t border-border pt-4" aria-label="필터 조건">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-semibold text-text focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        필터 조건
        <span className="ml-auto text-xs font-normal text-muted">
          {filters.length ? `${filters.length}개` : '선택 사항'}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-3 space-y-3">
        {visibleFilters.map((filter, index) => (
          <div
            key={filter.id}
            role="group"
            aria-label={`${index + 1}번 필터 조건`}
            className="min-w-0 space-y-3 border-t border-border pt-4 first:border-0 first:pt-0"
          >
            <div className="flex min-w-0 items-center gap-2">
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 컬럼`}
                value={filter.column}
                options={analysisColumns(target)}
                onChange={column => patch(filter.id, { column, operator: 'eq', value: '' })}
                placeholder="필터할 컬럼 선택"
                disabled={disabled}
                className="min-w-0 flex-1"
              />
              {filters.length > 0 && (
                <button
                  type="button"
                  aria-label={`${index + 1}번 필터 삭제`}
                  disabled={disabled}
                  onClick={() => onChange(filters.filter(item => item.id !== filter.id))}
                  className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="space-y-2">
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 조건`}
                value={filter.column ? filter.operator : ''}
                placeholder="조건 선택"
                options={analysisFilterOptions(target.source, filter.column)}
                onChange={operator => patch(filter.id, { operator, value: '' })}
                disabled={disabled || !filter.column}
                className="w-full min-w-0"
              />
            </div>
            {filterNeedsValue(filter.operator) && (
              <label className="block space-y-2">
                <span className="sr-only">조건 값</span>
                <input
                  aria-label={`${index + 1}번 필터 값`}
                  value={filter.value}
                  disabled={disabled || !filter.column}
                  onChange={event => patch(filter.id, { value: event.target.value })}
                  placeholder="조건 값 입력"
                  className="h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus-visible:outline-2 focus-visible:outline-primary disabled:bg-background disabled:text-disabled"
                />
              </label>
            )}
          </div>
        ))}
        {filters.length > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange([...filters, { id: uuidv4(), column: '', operator: 'eq', value: '' }])
            }
            className={`${secondaryButtonClass} w-full gap-2 disabled:cursor-not-allowed disabled:text-disabled`}
          >
            <Plus size={14} aria-hidden="true" />
            조건 추가
          </button>
        )}
        {filters.length > 1 && (
          <p className="text-xs leading-5 text-muted">모든 조건을 만족하는 데이터만 분석합니다.</p>
        )}
      </div>
    </details>
  );
}
