import { v4 as uuidv4 } from "uuid";
import { Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisFilterOptions,
  filterNeedsValue,
} from './missionAnalysisConditions';

const conditionLabels = {
  eq: '인',
  ne: '이 아닌',
  gt: '보다 큰',
  gte: '이상인',
  lt: '보다 작은',
  lte: '이하인',
  contains: '이 포함된',
  empty: '비어 있는',
  notEmpty: '비어 있지 않은',
};

export default function MissionAnalysisFilters({ target, filters, onChange, disabled }) {
  const patch = (id, change) =>
    onChange(filters.map(filter => (filter.id === id ? { ...filter, ...change } : filter)));
  return (
    <section className="shrink-0 space-y-4 border-t border-border pt-6" aria-label="필터 조건">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">
          필터 조건 <span className="ml-1 text-xs font-normal text-muted">선택 사항</span>
        </h2>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange([
              ...filters,
              { id: uuidv4(), column: '', operator: 'eq', value: '' },
            ])
          }
          className="inline-flex cursor-pointer items-center gap-1 rounded-sm text-xs text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          <Plus size={14} aria-hidden="true" />
          조건 추가
        </button>
      </div>
      {!filters.length && (
        <p className="text-sm leading-6 text-muted">
          조건을 추가하지 않으면 전체 데이터를 분석합니다.
        </p>
      )}
      <div className="space-y-4">
        {filters.map((filter, index) => (
          <div
            key={filter.id}
            role="group"
            aria-label={`${index + 1}번 필터 문장`}
            className="flex flex-wrap items-center gap-x-2 gap-y-3 text-sm leading-6 text-text"
          >
            <CustomDropdown
              ariaLabel={`${index + 1}번 필터 컬럼`}
              value={filter.column}
              options={analysisColumns(target)}
              onChange={column => patch(filter.id, { column, operator: 'eq', value: '' })}
              placeholder="필터할 컬럼"
              disabled={disabled}
              className="w-full min-w-0 sm:w-auto sm:min-w-32 sm:max-w-60"
            />
            <span>{filter.operator === 'contains' ? '에' : '값이'}</span>
            {filterNeedsValue(filter.operator) && (
              <input
                aria-label={`${index + 1}번 필터 값`}
                value={filter.value}
                disabled={disabled || !filter.column}
                onChange={event => patch(filter.id, { value: event.target.value })}
                placeholder="값 입력"
                className="h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus-visible:outline-2 focus-visible:outline-primary disabled:bg-background disabled:text-disabled sm:w-36"
              />
            )}
            <CustomDropdown
              ariaLabel={`${index + 1}번 필터 조건`}
              value={filter.operator}
              options={analysisFilterOptions(target.source, filter.column).map(option => ({
                ...option,
                label: conditionLabels[option.value] ?? option.label,
              }))}
              onChange={operator => patch(filter.id, { operator, value: '' })}
              disabled={disabled || !filter.column}
              className="w-full min-w-0 sm:w-auto sm:min-w-28 sm:max-w-48"
            />
            <span>데이터만 봅니다.</span>
            <button
              type="button"
              aria-label={`${index + 1}번 필터 삭제`}
              disabled={disabled}
              onClick={() => onChange(filters.filter(item => item.id !== filter.id))}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:text-disabled"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {filters.length > 1 && (
        <p className="text-xs leading-5 text-muted">모든 조건을 만족하는 데이터만 분석합니다.</p>
      )}
    </section>
  );
}
