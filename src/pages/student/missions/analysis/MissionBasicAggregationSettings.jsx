import { v4 as uuidv4 } from 'uuid';
import { Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisMetricOptions,
  analysisMetricName,
  analysisGroupColumns,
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
  const groups = analysisGroupColumns(groupBy);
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
    <div className="min-w-0 space-y-5">
      <section aria-label={basisLabel} className="space-y-2">
        <h3 className="text-sm font-medium text-text">{basisLabel}</h3>
        <CustomDropdown
          multiple={!basisOptions}
          ariaLabel={basisLabel}
          value={basisOptions ? groupBy : groups}
          options={basisOptions ?? analysisColumns(target)}
          selectedLabel={
            basisOptions ? undefined : groups.length ? groups.join(' · ') : '전체 데이터'
          }
          placeholder={basisOptions ? '기간 기준 선택' : '전체 데이터'}
          onChange={onGroupBy}
          disabled={disabled}
          className="w-full min-w-0"
        />
      </section>
      <section aria-label="집계 항목" className="min-w-0 space-y-3">
        <h3 className="text-sm font-medium text-text">집계 항목</h3>
        {metrics.map((metric, index) => (
          <div
            key={metric.id}
            role="group"
            aria-label={`${index + 1}번 집계 항목`}
            className="min-w-0 space-y-3 rounded-xl border border-border bg-background p-3"
          >
            <div className="flex min-h-7 items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-muted">항목 {index + 1}</h4>
              {metrics.length > 1 && (
                <button
                  type="button"
                  aria-label={`${index + 1}번 집계 삭제`}
                  disabled={disabled}
                  onClick={() => onAggregations(metrics.filter(item => item.id !== metric.id))}
                  className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">대상 컬럼</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 집계 컬럼`}
                value={metric.column}
                options={[
                  { value: '*', label: '전체 행' },
                  ...analysisColumns(target).map(column => ({ value: column, label: column })),
                ]}
                placeholder="대상 컬럼 선택"
                onChange={column => patch(metric.id, { column, fn: '' })}
                disabled={disabled}
                className="w-full min-w-0"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">계산 방법</p>
              <CustomDropdown
                ariaLabel={`${index + 1}번 집계 함수`}
                value={metric.fn}
                options={analysisMetricOptions(target.source, metric.column).map(option => ({
                  ...option,
                  label: option.label.split(' (')[0],
                }))}
                placeholder="계산 방법 선택"
                onChange={fn => patch(metric.id, { fn })}
                disabled={disabled || !metric.column}
                className="w-full min-w-0"
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onAggregations([...metrics, { id: uuidv4(), column: '', fn: '', name: '' }])
          }
          className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          <Plus size={14} aria-hidden="true" />
          집계 항목 추가
        </button>
      </section>
    </div>
  );
}
