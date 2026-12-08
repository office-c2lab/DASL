import { Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisMetricOptions,
  analysisMetricName,
} from './missionAnalysisConditions';

export default function MissionBasicAggregationSettings({
  target,
  groupBy,
  aggregations,
  onGroupBy,
  onAggregations,
  disabled,
}) {
  function patch(id, change) {
    onAggregations(
      aggregations.map(metric => {
        if (metric.id !== id) return metric;
        const next = { ...metric, ...change };
        if (!('name' in change) && (!metric.name || metric.name === analysisMetricName(metric)))
          next.name = analysisMetricName(next);
        return next;
      })
    );
  }
  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <p className="text-sm text-muted">그룹 기준</p>
        <CustomDropdown
          ariaLabel="그룹 기준"
          value={groupBy}
          options={[
            { value: '', label: '전체 데이터' },
            ...analysisColumns(target).map(column => ({ value: column, label: column })),
          ]}
          onChange={onGroupBy}
          disabled={disabled}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-text">집계 조건</h3>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onAggregations([
              ...aggregations,
              { id: crypto.randomUUID(), column: '', fn: '', name: '' },
            ])
          }
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-primary disabled:text-disabled"
        >
          <Plus size={14} aria-hidden="true" />
          집계 추가
        </button>
      </div>
      {!aggregations.length && (
        <p className="text-xs text-muted">집계할 컬럼과 계산 방법을 추가해 주세요.</p>
      )}
      {aggregations.map((metric, index) => (
        <div key={metric.id} className="space-y-2 rounded-lg bg-background p-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div className="min-w-0 space-y-2">
              <p className="text-xs text-muted">대상 컬럼</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 집계 컬럼`}
                value={metric.column}
                options={[
                  { value: '*', label: '전체 행' },
                  ...analysisColumns(target).map(column => ({ value: column, label: column })),
                ]}
                placeholder="컬럼 선택"
                disabled={disabled}
                onChange={column => patch(metric.id, { column, fn: '' })}
              />
            </div>
            <div className="col-start-1 min-w-0 space-y-2 sm:col-start-auto">
              <p className="text-xs text-muted">계산 방법</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 집계 함수`}
                value={metric.fn}
                options={analysisMetricOptions(target.source, metric.column)}
                placeholder="집계 함수 선택"
                disabled={disabled || !metric.column}
                onChange={fn => patch(metric.id, { fn })}
              />
            </div>
            <label className="col-start-1 block min-w-0 space-y-2 sm:col-start-auto">
              <span className="block text-xs text-muted">결과 이름</span>
              <input
                aria-label={`${index + 1}번 집계 결과 이름`}
                value={metric.name}
                onChange={event => patch(metric.id, { name: event.target.value })}
                placeholder="결과 컬럼명"
                disabled={disabled}
                className="block h-12 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-primary disabled:text-disabled"
              />
            </label>
            <button
              type="button"
              aria-label={`${index + 1}번 집계 삭제`}
              disabled={disabled}
              onClick={() => onAggregations(aggregations.filter(item => item.id !== metric.id))}
              className="col-start-2 row-start-1 flex h-12 cursor-pointer items-center self-end p-2 text-muted hover:text-primary disabled:text-disabled sm:col-start-auto sm:row-start-auto"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          {metric.column && metric.fn && (
            <p className="text-xs leading-5 text-muted">
              {groupBy ? `${groupBy}별로` : '전체 데이터에서'}{' '}
              {metric.column === '*' ? '행' : metric.column}의{' '}
              {
                analysisMetricOptions(target.source, metric.column).find(
                  option => option.value === metric.fn
                )?.label
              }
              을 계산합니다.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
