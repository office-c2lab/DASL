import { useState } from 'react';
import MissionAggregationGuideDialog from './MissionAggregationGuideDialog';
import { ArrowRight, CircleHelp, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { getPreprocessingColumnType } from './missionPreprocessing';
import {
  linkageFunctionLabel,
  linkageAggregateOptions,
  updateLinkageMetric,
  describeLinkageMetric,
} from './missionLinkageEngine';
import { getLinkageColumnRestriction } from './missionLinkagePrivacy';

export default function MissionLinkageAggregations({ inputs, config, onChange, disabled }) {
  const [guideOpen, setGuideOpen] = useState(false);
  function update(inputId, index, changes) {
    let updated = updateLinkageMetric(config.aggregations[inputId][index], changes);
    if (updated.alias && updated.aliasEdited === false) {
      const used = new Set(
        Object.entries(config.aggregations).flatMap(([id, metrics]) =>
          metrics
            .filter((_, position) => id !== inputId || position !== index)
            .map(metric => metric.alias)
        )
      );
      if (used.has(updated.alias))
        updated = {
          ...updated,
          alias: `${inputs.find(input => input.id === inputId).name} ${updated.alias}`,
        };
      const baseAlias = updated.alias;
      let suffix = 2;
      while (used.has(updated.alias)) updated = { ...updated, alias: `${baseAlias} ${suffix++}` };
    }
    onChange({
      ...config,
      aggregations: {
        ...config.aggregations,
        [inputId]: config.aggregations[inputId].map((metric, position) =>
          position === index ? updated : metric
        ),
      },
    });
  }
  return (
    <section aria-label="집계 조건" className="space-y-4 border-b border-border py-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">집계 조건</h2>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs text-muted hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <CircleHelp size={14} aria-hidden="true" />
          집계 함수 안내
        </button>
      </div>
      <div className="divide-y divide-border">
        {inputs.map(input => (
          <section
            key={input.id}
            aria-label={`${input.name} 집계 조건`}
            className="min-w-0 space-y-3 py-4 first:pt-0"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium text-text">{input.name}</h3>
              <button
                type="button"
                aria-label={`${input.name} 집계 추가`}
                disabled={disabled}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs text-primary hover:bg-soft-blue disabled:cursor-not-allowed disabled:text-disabled"
                onClick={() =>
                  onChange({
                    ...config,
                    aggregations: {
                      ...config.aggregations,
                      [input.id]: [
                        ...config.aggregations[input.id],
                        {
                          id: crypto.randomUUID(),
                          column: '',
                          fn: '',
                          alias: '',
                          aliasEdited: false,
                        },
                      ],
                    },
                  })
                }
              >
                <Plus size={14} aria-hidden="true" />
                집계 추가
              </button>
            </div>
            {config.aggregations[input.id].map((metric, index) => {
              const numeric = ['integer', 'real'].includes(
                getPreprocessingColumnType(input, metric.column)
              );
              return (
                <div key={metric.id} className="overflow-x-auto rounded-xl">
                  <div
                    role="group"
                    aria-label={`${input.name} ${index + 1}번 집계 조건`}
                    className="flex min-w-[38rem] items-center gap-2 rounded-xl bg-background p-3"
                  >
                    <CustomDropdown
                      ariaLabel={`${input.name} ${index + 1}번 집계 함수`}
                      value={metric.fn}
                      placeholder="집계 함수 선택"
                      selectedLabel={metric.fn ? linkageFunctionLabel(metric.fn) : undefined}
                      options={linkageAggregateOptions.map(option => ({
                        ...option,
                        disabled:
                          !metric.column || option.value === 'count'
                            ? false
                            : option.value === 'countDistinct'
                              ? metric.column === '__rows__'
                              : !numeric,
                      }))}
                      onChange={fn => update(input.id, index, { fn })}
                      disabled={disabled}
                      className="w-max shrink-0 [&>button]:h-8 [&>button]:w-auto [&>button]:whitespace-nowrap [&>button]:gap-1 [&>button]:border-soft-blue [&>button]:bg-soft-blue [&>button]:px-2 [&>button]:text-xs [&>button]:text-primary"
                      floating
                    />
                    <span aria-hidden="true" className="shrink-0 text-muted">
                      (
                    </span>
                    <CustomDropdown
                      ariaLabel={`${input.name} ${index + 1}번 집계 컬럼`}
                      value={metric.column}
                      placeholder="대상 컬럼 선택"
                      options={[
                        { value: '__rows__', label: '전체 행' },
                        ...input.columns.map(column => ({
                          value: column,
                          label: `${column}${getLinkageColumnRestriction(input, column) ? ` · ${getLinkageColumnRestriction(input, column)}` : ''}`,
                          disabled: Boolean(getLinkageColumnRestriction(input, column)),
                        })),
                      ]}
                      onChange={column =>
                        update(input.id, index, {
                          column,
                          ...(column === '__rows__' ||
                          (!['integer', 'real'].includes(
                            getPreprocessingColumnType(input, column)
                          ) &&
                            !['count', 'countDistinct'].includes(metric.fn))
                            ? metric.fn && metric.fn !== 'count'
                              ? { fn: '' }
                              : {}
                            : {}),
                        })
                      }
                      disabled={disabled}
                      className="min-w-32 flex-1 [&>button]:h-11"
                      floating
                    />
                    <span aria-hidden="true" className="shrink-0 text-muted">
                      )
                    </span>
                    <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-disabled" />
                    <input
                      aria-label={`${input.name} ${index + 1}번 결과 컬럼명`}
                      value={metric.alias}
                      placeholder="결과 컬럼명 입력"
                      maxLength={100}
                      disabled={disabled}
                      onChange={event =>
                        update(input.id, index, { alias: event.target.value, aliasEdited: true })
                      }
                      className="h-9 min-w-32 flex-1 rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:bg-background"
                    />
                    <button
                      type="button"
                      aria-label={`${input.name} ${index + 1}번 집계 삭제`}
                      disabled={disabled || config.aggregations[input.id].length === 1}
                      onClick={() =>
                        onChange({
                          ...config,
                          aggregations: {
                            ...config.aggregations,
                            [input.id]: config.aggregations[input.id].filter(
                              (_, position) => position !== index
                            ),
                          },
                        })
                      }
                      className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted hover:bg-soft-blue disabled:cursor-not-allowed disabled:text-disabled"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="px-3 py-2 text-xs leading-5 text-muted">
                    {describeLinkageMetric(
                      input,
                      metric,
                      config.keys
                        .map(key =>
                          input.id === config.baseDatasetId
                            ? key.baseColumn
                            : key.targets?.[input.id]
                        )
                        .filter(Boolean)
                    )}
                  </p>
                </div>
              );
            })}
          </section>
        ))}
      </div>
      {guideOpen && <MissionAggregationGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
