import { Plus, X } from 'lucide-react';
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
    <section className="shrink-0 space-y-3 border-b border-border pb-4" aria-label="공통 필터 조건">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-text">공통 필터 조건</h2>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange([
              ...filters,
              { id: crypto.randomUUID(), column: '', operator: 'eq', value: '' },
            ])
          }
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-primary disabled:text-disabled"
        >
          <Plus size={14} aria-hidden="true" />
          필터 추가
        </button>
      </div>
      {!filters.length ? (
        <p className="text-xs text-muted">전체 데이터를 분석합니다.</p>
      ) : (
        <>
          <p className="text-xs text-muted">모든 조건을 만족하는 데이터를 분석합니다.</p>
          {filters.map((filter, index) => (
            <div
              key={filter.id}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 컬럼`}
                value={filter.column}
                options={analysisColumns(target)}
                onChange={column => patch(filter.id, { column, operator: 'eq', value: '' })}
                placeholder="대상 컬럼"
                disabled={disabled}
              />
              <CustomDropdown
                ariaLabel={`${index + 1}번 필터 조건`}
                value={filter.operator}
                options={analysisFilterOptions(target.source, filter.column)}
                onChange={operator => patch(filter.id, { operator, value: '' })}
                disabled={disabled || !filter.column}
              />
              <input
                aria-label={`${index + 1}번 필터 값`}
                value={filter.value}
                disabled={disabled || !filter.column || !filterNeedsValue(filter.operator)}
                onChange={event => patch(filter.id, { value: event.target.value })}
                placeholder={filterNeedsValue(filter.operator) ? '조건 값 입력' : '값 입력 불필요'}
                className="col-span-2 row-start-2 h-12 min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-primary disabled:bg-background disabled:text-disabled sm:col-span-1 sm:row-start-auto"
              />
              <button
                type="button"
                aria-label={`${index + 1}번 필터 삭제`}
                disabled={disabled}
                onClick={() => onChange(filters.filter(item => item.id !== filter.id))}
                className="col-start-3 row-start-1 cursor-pointer p-1 text-muted hover:text-primary disabled:text-disabled sm:col-start-auto sm:row-start-auto"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
