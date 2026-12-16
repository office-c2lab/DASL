import { v4 as uuidv4 } from 'uuid';
import { ChevronDown, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisFilterOptions,
  filterNeedsValue,
} from './missionAnalysisConditions';

export default function MissionAnalysisFilters({ target, filters, onChange, disabled }) {
  const patch = (id, change) =>
    onChange(filters.map(filter => (filter.id === id ? { ...filter, ...change } : filter)));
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
        {!filters.length && (
          <p className="text-xs leading-6 text-muted">
            필터를 추가하지 않으면 전체 데이터를 분석합니다.
          </p>
        )}
        {filters.map((filter, index) => (
          <div
            key={filter.id}
            role="group"
            aria-label={`${index + 1}번 필터 조건`}
            className="min-w-0 space-y-3 rounded-xl border border-border bg-background p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-muted">조건 {index + 1}</h4>
              <button
                type="button"
                aria-label={`${index + 1}번 필터 삭제`}
                disabled={disabled}
                onClick={() => onChange(filters.filter(item => item.id !== filter.id))}
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">대상 컬럼</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 컬럼`}
                value={filter.column}
                options={analysisColumns(target)}
                onChange={column => patch(filter.id, { column, operator: 'eq', value: '' })}
                placeholder="필터할 컬럼 선택"
                disabled={disabled}
                className="w-full min-w-0"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">조건</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 조건`}
                value={filter.operator}
                options={analysisFilterOptions(target.source, filter.column)}
                onChange={operator => patch(filter.id, { operator, value: '' })}
                disabled={disabled || !filter.column}
                className="w-full min-w-0"
              />
            </div>
            {filterNeedsValue(filter.operator) && (
              <label className="block space-y-2">
                <span className="text-xs font-medium text-muted">조건 값</span>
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
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange([...filters, { id: uuidv4(), column: '', operator: 'eq', value: '' }])
          }
          className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          <Plus size={14} aria-hidden="true" />
          조건 추가
        </button>
        {filters.length > 1 && (
          <p className="text-xs leading-5 text-muted">모든 조건을 만족하는 데이터만 분석합니다.</p>
        )}
      </div>
    </details>
  );
}
