import { Link } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';
import { getPreprocessingColumnType, getPreprocessingTypeLabel } from './missionPreprocessing';
import {
  changeLinkageBase,
  linkageAggregateOptions,
  linkageJoinOptions,
} from './missionLinkageEngine';

const sectionClass = 'space-y-4 border-b border-border py-5';
const titleClass = 'text-sm font-semibold text-text';
const addClass =
  'inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs text-primary hover:bg-soft-blue disabled:cursor-not-allowed disabled:text-disabled';
function Field({ label, children }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">{label}</p>
      {children}
    </div>
  );
}

export default function MissionLinkageSettings({
  missionId,
  inputs,
  config,
  onChange,
  disabled,
  preview,
}) {
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const gridClass =
    inputs.length > 2 ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'grid gap-3 sm:grid-cols-2';
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  function updateKey(index, id, column) {
    onChange({
      ...config,
      keys: config.keys.map((key, position) =>
        position !== index
          ? key
          : id === base.id
            ? { ...key, baseColumn: column }
            : { ...key, targets: { ...key.targets, [id]: column } }
      ),
    });
  }
  function updateMetric(id, index, changes) {
    onChange({
      ...config,
      aggregations: {
        ...config.aggregations,
        [id]: config.aggregations[id].map((metric, position) =>
          position === index ? { ...metric, ...changes } : metric
        ),
      },
    });
  }
  return (
    <div>
      <section className={sectionClass} aria-label="연계 데이터셋">
        <div className="flex items-center justify-between gap-3">
          <h2 className={titleClass}>연계 데이터셋</h2>
          <Link
            to={getStudentMissionDestination(missionId, 'linkage').to}
            className="text-xs text-primary hover:text-deep-blue"
          >
            데이터셋 변경
          </Link>
        </div>
        <div className={gridClass}>
          {ordered.map((input, index) => (
            <div key={input.id} className="min-w-0 rounded-xl border border-border p-4">
              <p className="text-xs text-muted">
                {index === 0 ? '기준 데이터셋' : '연계 대상 데이터셋'}
              </p>
              {index === 0 ? (
                <div className="mt-2">
                  <CustomDropdown
                    ariaLabel="기준 데이터셋"
                    value={base.id}
                    options={inputs.map(item => ({ value: item.id, label: item.name }))}
                    onChange={id => onChange(changeLinkageBase(config, id))}
                    disabled={disabled}
                    floating
                  />
                </div>
              ) : (
                <p className="mt-2 text-sm font-medium text-text">{input.name}</p>
              )}
              <p className="mt-2 text-xs text-muted tabular-nums">
                {input.rows.length.toLocaleString()}행 · {input.columns.length}열
              </p>
              <p className="mt-3 border-t border-border pt-3 text-xs text-primary">
                데이터 전처리 완료
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className={sectionClass} aria-label="연계 기준">
        <div className="flex items-center justify-between gap-3">
          <h2 className={titleClass}>연계 기준</h2>
          <button
            type="button"
            disabled={disabled}
            className={addClass}
            onClick={() => {
              const column =
                base.columns.find(name => !config.keys.some(key => key.baseColumn === name)) ?? '';
              onChange({
                ...config,
                keys: [
                  ...config.keys,
                  {
                    id: crypto.randomUUID(),
                    baseColumn: column,
                    targets: Object.fromEntries(
                      ordered
                        .slice(1)
                        .map(input => [input.id, input.columns.includes(column) ? column : ''])
                    ),
                  },
                ],
              });
            }}
          >
            <Plus size={14} aria-hidden="true" />
            기준 추가
          </button>
        </div>
        {config.keys.map((key, index) => (
          <div key={key.id} className="flex items-end gap-2">
            <div className={`${gridClass} min-w-0 flex-1`}>
              {ordered.map(input => {
                const column = input.id === base.id ? key.baseColumn : key.targets[input.id];
                return (
                  <Field
                    key={input.id}
                    label={
                      <span className="flex flex-wrap justify-between gap-2">
                        <span>{input.name}</span>
                        <span>
                          {getPreprocessingTypeLabel(getPreprocessingColumnType(input, column))}
                        </span>
                      </span>
                    }
                  >
                    <CustomDropdown
                      ariaLabel={`${index + 1}번 연계 기준 ${input.name}`}
                      value={column}
                      options={input.columns.map(name => ({ value: name, label: name }))}
                      onChange={value => updateKey(index, input.id, value)}
                      disabled={disabled}
                      floating
                    />
                  </Field>
                );
              })}
            </div>
            <button
              type="button"
              aria-label={`${index + 1}번 연계 기준 삭제`}
              disabled={disabled || config.keys.length === 1}
              onClick={() =>
                onChange({
                  ...config,
                  keys: config.keys.filter((_, position) => position !== index),
                })
              }
              className="mb-2 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </section>
      <section className={sectionClass} aria-label="집계 조건">
        <h2 className={titleClass}>집계 조건</h2>
        <div className={`${gridClass} items-start`}>
          {ordered.map(input => (
            <section key={input.id} className="min-w-0 rounded-xl border border-border p-4">
              <h3 className="border-b border-border pb-3 text-sm font-medium text-text">
                {input.name}
              </h3>
              <div className="divide-y divide-border">
                {config.aggregations[input.id].map((metric, index) => (
                  <div
                    key={metric.id}
                    role="group"
                    aria-label={`${input.name} ${index + 1}번 집계 조건`}
                    className="space-y-3 py-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted">집계 {index + 1}</p>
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
                        className="flex size-6 cursor-pointer items-center justify-center rounded text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <Field label="집계 컬럼">
                      <CustomDropdown
                        ariaLabel={`${input.name} ${index + 1}번 집계 컬럼`}
                        value={metric.column}
                        options={[
                          { value: '__rows__', label: '전체 행' },
                          ...input.columns.map(column => ({ value: column, label: column })),
                        ]}
                        onChange={column =>
                          updateMetric(input.id, index, {
                            column,
                            ...(!['integer', 'real'].includes(
                              getPreprocessingColumnType(input, column)
                            )
                              ? { fn: 'count' }
                              : {}),
                          })
                        }
                        disabled={disabled}
                        floating
                      />
                    </Field>
                    <Field label="집계 함수">
                      <CustomDropdown
                        ariaLabel={`${input.name} ${index + 1}번 집계 함수`}
                        value={metric.fn}
                        options={linkageAggregateOptions.map(option => ({
                          ...option,
                          disabled:
                            option.value !== 'count' &&
                            !['integer', 'real'].includes(
                              getPreprocessingColumnType(input, metric.column)
                            ),
                        }))}
                        onChange={fn => updateMetric(input.id, index, { fn })}
                        disabled={disabled}
                        floating
                      />
                    </Field>
                    <label className="block space-y-2 text-xs text-muted">
                      <span>결과 컬럼명</span>
                      <input
                        aria-label={`${input.name} ${index + 1}번 결과 컬럼명`}
                        maxLength={100}
                        value={metric.alias}
                        disabled={disabled}
                        onChange={event =>
                          updateMetric(input.id, index, { alias: event.target.value })
                        }
                        className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:bg-background"
                      />
                    </label>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={disabled}
                className={`${addClass} w-full border border-border`}
                onClick={() =>
                  onChange({
                    ...config,
                    aggregations: {
                      ...config.aggregations,
                      [input.id]: [
                        ...config.aggregations[input.id],
                        {
                          id: crypto.randomUUID(),
                          column: '__rows__',
                          fn: 'count',
                          alias: `${input.name} 개수 ${config.aggregations[input.id].length + 1}`,
                        },
                      ],
                    },
                  })
                }
              >
                <Plus size={14} aria-hidden="true" />
                집계 조건 추가
              </button>
            </section>
          ))}
        </div>
      </section>
      <section className="space-y-4 py-5" aria-label="연계 방식">
        <h2 className={titleClass}>연계 방식</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {linkageJoinOptions.map(option => (
            <label
              key={option.value}
              className={`relative block rounded-xl border p-4 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${config.joinType === option.value ? 'border-primary bg-soft-blue' : 'border-border bg-surface'}`}
            >
              <span className="flex items-center gap-2 text-sm text-text">
                <SelectionCheckbox
                  type="radio"
                  name="linkage-join-type"
                  aria-label={option.label}
                  checked={config.joinType === option.value}
                  disabled={disabled}
                  onChange={() => onChange({ ...config, joinType: option.value })}
                />
                {option.label}
              </span>
              <div aria-hidden="true" className="relative mx-auto my-4 h-24 w-36">
                <div
                  className={`absolute left-0 size-24 rounded-full border border-muted ${option.value === 'left' ? 'bg-primary/30' : 'bg-background'}`}
                />
                <div className="absolute left-12 size-24 rounded-full border border-muted bg-background" />
                <div className="absolute left-12 size-24 overflow-hidden rounded-full">
                  <div className="absolute -left-12 size-24 rounded-full bg-primary" />
                </div>
                <span className="absolute top-10 left-5 text-xs text-text">A</span>
                <span className="absolute top-10 right-5 text-xs text-text">B</span>
              </div>
              <p className="text-center text-xs text-muted">{option.sql}</p>
              <p className="mt-3 text-xs leading-5 text-muted">{option.description}</p>
            </label>
          ))}
        </div>
      </section>
      {preview.result && (
        <section aria-label="연계 방식 미리보기" className="rounded-xl bg-background p-4">
          <h2 className="mb-3 text-xs font-medium text-text">연계 방식 미리보기 · 최대 5행</h2>
          <div className="overflow-x-auto">
            <table className="w-max min-w-full text-left text-xs">
              <thead className="text-muted">
                <tr>
                  {preview.result.columns.map(column => (
                    <th key={column} className="border-b border-border px-3 py-2 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {preview.result.rows.slice(0, 5).map((row, index) => (
                  <tr key={index}>
                    {row.map((value, column) => (
                      <td key={column} className="px-3 py-2 whitespace-nowrap text-text">
                        {value === null ? '빈 값' : String(value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!preview.result.rows.length && (
              <p className="py-5 text-xs text-muted">연계 조건에 맞는 결과가 없습니다.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
