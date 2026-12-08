import { useState } from 'react';
import MissionAggregationGuideDialog from './MissionAggregationGuideDialog';
import { ArrowRight, CircleHelp, Minus, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { getPreprocessingColumnType } from '../preprocessing/missionPreprocessing';
import {
  linkageFunctionLabel,
  linkageAggregateOptions,
  updateLinkageMetric,
  describeLinkageMetric,
} from './missionLinkageEngine';
import { getLinkageColumnRestriction } from './missionLinkagePrivacy';
import { getLinkageAggregationWarning } from './missionLinkageQuality';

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
  function add(inputId) {
    onChange({
      ...config,
      aggregations: {
        ...config.aggregations,
        [inputId]: [
          ...config.aggregations[inputId],
          { id: crypto.randomUUID(), column: '', fn: '', alias: '', aliasEdited: false },
        ],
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
      <div className="-mx-1.5 min-w-0 overflow-x-auto overscroll-contain p-1.5">
        <div className="min-w-[36rem] space-y-5">
          {inputs.map((input, inputIndex) => (
            <section key={input.id} aria-label={`${input.name} 집계 조건`} className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                데이터셋 {String.fromCharCode(65 + inputIndex)} · {input.name}
              </h3>
              <div
                aria-hidden="true"
                className="grid grid-cols-[1.5rem_minmax(0,1fr)_1.25rem_minmax(0,1fr)_1rem_minmax(0,1fr)_1.5rem_1.5rem] gap-1 text-xs text-muted"
              >
                <span />
                <span>대상 컬럼</span>
                <span />
                <span>계산 방법</span>
                <span />
                <span>결과 이름</span>
                <span />
                <span />
              </div>
              {config.aggregations[input.id].map((metric, index) => {
                const numeric = ['integer', 'real'].includes(
                  getPreprocessingColumnType(input, metric.column)
                );
                const description = describeLinkageMetric(
                  metric,
                  config.keys
                    .map(key =>
                      input.id === config.baseDatasetId ? key.baseColumn : key.targets?.[input.id]
                    )
                    .filter(Boolean)
                );
                const warning = getLinkageAggregationWarning(input, metric);
                return (
                  <div
                    key={metric.id}
                    role="group"
                    aria-label={`${input.name} ${index + 1}번 집계 조건`}
                    aria-description={description}
                    className="space-y-1"
                  >
                    <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_1.25rem_minmax(0,1fr)_1rem_minmax(0,1fr)_1.5rem_1.5rem] items-center gap-1">
                      <span
                        title={`데이터셋 ${String.fromCharCode(65 + inputIndex)} · ${input.name}`}
                        className="flex h-7 items-center justify-center rounded-md bg-background text-xs font-medium text-text"
                      >
                        {String.fromCharCode(65 + inputIndex)}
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
                        className="min-w-0 [&>button]:h-8 [&>button]:rounded-lg [&>button]:bg-surface [&>button]:px-2"
                        floating
                      />
                      <Minus
                        size={20}
                        strokeWidth={1}
                        aria-hidden="true"
                        className="text-light-blue"
                      />
                      <CustomDropdown
                        ariaLabel={`${input.name} ${index + 1}번 집계 함수`}
                        value={metric.fn}
                        placeholder={metric.column ? '계산 방법 선택' : '대상 컬럼을 먼저 선택'}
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
                        disabled={disabled || !metric.column}
                        className="min-w-0 [&>button]:h-auto [&>button]:min-h-8 [&>button]:rounded-lg [&>button]:border-soft-blue [&>button]:bg-soft-blue [&>button]:px-2 [&>button]:py-1 [&>button]:text-primary [&>button>span]:overflow-visible [&>button>span]:whitespace-normal [&>button>span]:break-words"
                        floating
                      />
                      <ArrowRight
                        size={12}
                        aria-hidden="true"
                        className="justify-self-center text-light-blue"
                      />
                      <input
                        aria-label={`${input.name} ${index + 1}번 결과 컬럼명`}
                        value={metric.alias}
                        placeholder="결과 이름 입력"
                        maxLength={100}
                        disabled={disabled}
                        onChange={event =>
                          update(input.id, index, { alias: event.target.value, aliasEdited: true })
                        }
                        className="h-8 min-w-0 w-full rounded-lg border border-border bg-background px-2 text-sm text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:text-disabled"
                      />
                      {index === 0 ? (
                        <button
                          type="button"
                          aria-label={`${input.name} 집계 추가`}
                          title={`${input.name} 집계 추가`}
                          disabled={disabled}
                          onClick={() => add(input.id)}
                          className="flex h-8 w-6 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      ) : (
                        <span aria-hidden="true" />
                      )}
                      <button
                        type="button"
                        aria-label={`${input.name} ${index + 1}번 집계 삭제`}
                        title="집계 삭제"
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
                        className="flex h-8 w-6 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="pl-7 text-xs leading-5 text-muted">{description}</p>
                    {warning && (
                      <p role="note" className="pl-7 text-xs leading-5 text-primary">
                        {warning}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      </div>
      {guideOpen && <MissionAggregationGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
