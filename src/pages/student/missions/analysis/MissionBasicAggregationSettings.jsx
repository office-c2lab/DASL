import { Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisMetricOptions,
  analysisMetricName,
} from './missionAnalysisConditions';

const emptyMetric = { id: 'initial', column: '', fn: '', name: '' };
export default function MissionBasicAggregationSettings({
  target,
  groupBy,
  aggregations,
  onGroupBy,
  onAggregations,
  disabled,
  basisLabel = '분석 기준',
  basisOptions,
}) {
  const metrics = aggregations.length ? aggregations : [emptyMetric];
  function patch(id, change) {
    onAggregations(
      metrics.map(metric => {
        if (metric.id !== id) return metric;
        const next = { ...metric, ...change };
        if (!metric.name || metric.name === analysisMetricName(metric))
          next.name = analysisMetricName(next);
        return next;
      })
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onAggregations([...metrics, { id: crypto.randomUUID(), column: '', fn: '', name: '' }])
          }
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-primary disabled:text-disabled"
        >
          <Plus size={13} aria-hidden="true" />
          지표 추가
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-muted">{basisLabel}</p>
          <CustomDropdown
            ariaLabel={basisLabel}
            value={groupBy}
            options={
              basisOptions ?? [
                { value: '', label: '전체 데이터' },
                ...analysisColumns(target).map(column => ({ value: column, label: column })),
              ]
            }
            placeholder="기준 컬럼 선택"
            onChange={onGroupBy}
            disabled={disabled}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1rem] gap-3 text-sm text-muted sm:grid">
            <span>분석 지표</span>
            <span>계산 방법</span>
            <span />
          </div>
          <div className="space-y-3">
            {metrics.map((metric, index) => (
              <div
                key={metric.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1rem] sm:gap-3"
              >
                <div className="min-w-0 space-y-2">
                  <p className="text-sm text-muted sm:hidden">분석 지표</p>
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
                  <p className="text-sm text-muted sm:hidden">계산 방법</p>
                  <CustomDropdown
                    ariaLabel={`${index + 1}번 집계 함수`}
                    value={metric.fn}
                    options={analysisMetricOptions(target.source, metric.column)}
                    placeholder="계산 방법 선택"
                    disabled={disabled || !metric.column}
                    onChange={fn => patch(metric.id, { fn })}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`${index + 1}번 집계 삭제`}
                  disabled={disabled}
                  onClick={() => onAggregations(metrics.filter(item => item.id !== metric.id))}
                  className="col-start-2 row-start-1 cursor-pointer text-disabled hover:text-primary sm:col-start-auto sm:row-start-auto"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
