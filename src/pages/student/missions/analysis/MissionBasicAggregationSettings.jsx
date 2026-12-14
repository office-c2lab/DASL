import { X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  analysisColumns,
  analysisMetricOptions,
  analysisMetricName,
  analysisGroupColumns,
} from './missionAnalysisConditions';

const emptyMetric = { id: 'initial', column: '', fn: '', name: '' };
const dropdownClass = 'w-full min-w-0 sm:w-auto sm:min-w-32 sm:max-w-60';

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
    <div className="space-y-4">
      <div className="space-y-4">
        {metrics.map((metric, index) => (
          <div
            key={metric.id}
            role="group"
            aria-label={`${index + 1}번 분석 문장`}
            className="flex flex-wrap items-center gap-x-2 gap-y-3 text-sm leading-6 text-text"
          >
            <CustomDropdown
              multiple={!basisOptions}
              ariaLabel={basisLabel}
              value={basisOptions ? groupBy : groups}
              options={
                basisOptions
                  ? basisOptions.map(option =>
                      typeof option === 'string'
                        ? { value: option, label: `${option}별로` }
                        : { ...option, label: `${option.label}별로` }
                    )
                  : analysisColumns(target)
              }
              selectedLabel={
                basisOptions
                  ? undefined
                  : groups.length
                    ? `${groups.join(' · ')}별로`
                    : '전체 데이터에서'
              }
              placeholder={basisOptions ? '기간 기준 선택' : '전체 데이터에서'}
              onChange={onGroupBy}
              disabled={disabled}
              className={dropdownClass}
            />
            <CustomDropdown
              ariaLabel={`${index + 1}번 집계 컬럼`}
              value={metric.column}
              options={[
                { value: '*', label: '전체 행' },
                ...analysisColumns(target).map(column => ({ value: column, label: column })),
              ]}
              placeholder="분석할 컬럼"
              onChange={column => patch(metric.id, { column, fn: '' })}
              disabled={disabled}
              className={dropdownClass}
            />
            <span aria-hidden="true">의</span>
            <CustomDropdown
              ariaLabel={`${index + 1}번 집계 함수`}
              value={metric.fn}
              options={analysisMetricOptions(target.source, metric.column).map(option => ({
                ...option,
                label: option.label.split(' (')[0],
              }))}
              placeholder="계산 방법"
              onChange={fn => patch(metric.id, { fn })}
              disabled={disabled || !metric.column}
              className="w-full min-w-0 sm:w-auto sm:min-w-24 sm:max-w-48"
            />
            <span>를 {basisOptions ? '확인합니다.' : '계산합니다.'}</span>
            {metrics.length > 1 && (
              <button
                type="button"
                aria-label={`${index + 1}번 집계 삭제`}
                disabled={disabled}
                onClick={() => onAggregations(metrics.filter(item => item.id !== metric.id))}
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:text-disabled"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
