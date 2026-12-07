import MissionLinkageAggregations from './MissionLinkageAggregations';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Equal, Link2, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';
import { changeLinkageBase, linkageJoinOptions, getLinkageKeyErrors } from './missionLinkageEngine';
import { getLinkageColumnOptions, updateLinkageKeyColumn } from './missionLinkageColumns';

const sectionClass = 'space-y-4 border-b border-border py-5';
const titleClass = 'text-sm font-semibold text-text';
function Field({ label, children, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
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
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  const keyErrors = getLinkageKeyErrors(inputs, config);
  function updateKey(index, id, column) {
    onChange(updateLinkageKeyColumn(inputs, config, index, id, column));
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          {ordered.map((input, index) => (
            <Fragment key={input.id}>
              {index > 0 && (
                <div className="flex shrink-0 items-center justify-center" aria-hidden="true">
                  <Link2 size={18} className="text-disabled" />
                </div>
              )}
              <div className="min-w-0 flex-1 rounded-xl bg-background p-3">
                <p className="text-sm text-muted">
                  {index === 0 ? '기준 데이터셋' : '연계 대상 데이터셋'} ·{' '}
                  {String.fromCharCode(65 + index)}
                </p>
                {index === 0 ? (
                  <div className="mt-2">
                    <CustomDropdown
                      ariaLabel="기준 데이터셋"
                      value={base.id}
                      options={inputs.map(item => ({ value: item.id, label: item.name }))}
                      onChange={id => onChange(changeLinkageBase(config, id))}
                      disabled={disabled}
                      className="[&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface"
                      floating
                    />
                  </div>
                ) : (
                  <p
                    title={input.name}
                    className="mt-2 flex h-10 items-center rounded-lg border border-border bg-surface px-3 text-sm text-text"
                  >
                    <span className="truncate">{input.name}</span>
                  </p>
                )}
                <p className="mt-2 text-xs text-muted tabular-nums">
                  {input.rows.length.toLocaleString()}행 · {input.columns.length}열
                </p>
              </div>
            </Fragment>
          ))}
        </div>
      </section>
      <section className={sectionClass} aria-label="연결 기준">
        <div className="flex items-center justify-between gap-3">
          <h2 className={titleClass}>연결 기준</h2>
          <button
            type="button"
            disabled={disabled}
            className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-background hover:text-text disabled:cursor-not-allowed disabled:text-disabled"
            onClick={() => {
              const next = {
                ...config,
                keys: [
                  ...config.keys,
                  {
                    id: crypto.randomUUID(),
                    baseColumn: '',
                    targets: {},
                  },
                ],
              };
              const index = next.keys.length - 1;
              const column = getLinkageColumnOptions(inputs, next, index, base.id).find(
                option => !option.disabled
              )?.value;
              onChange(
                column ? updateLinkageKeyColumn(inputs, next, index, base.id, column) : next
              );
            }}
          >
            <Plus size={14} aria-hidden="true" />
            기준 추가
          </button>
        </div>
        {config.keys.map((key, index) => (
          <div key={key.id} className="space-y-2">
            <div className="flex items-end gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-end">
                {ordered.map((input, inputIndex) => {
                  const column = input.id === base.id ? key.baseColumn : key.targets[input.id];
                  return (
                    <Fragment key={input.id}>
                      {inputIndex > 0 && (
                        <span
                          aria-hidden="true"
                          className="flex h-6 shrink-0 items-center justify-center text-muted sm:h-10"
                        >
                          <Equal size={14} />
                        </span>
                      )}
                      <Field label={input.name} className="min-w-0 flex-1">
                        <CustomDropdown
                          ariaLabel={`${index + 1}번 연결 기준 ${input.name}`}
                          value={column}
                          options={getLinkageColumnOptions(inputs, config, index, input.id)}
                          onChange={value => updateKey(index, input.id, value)}
                          disabled={disabled}
                          className="[&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface"
                          floating
                        />
                      </Field>
                    </Fragment>
                  );
                })}
              </div>
              <button
                type="button"
                aria-label={`${index + 1}번 연결 기준 삭제`}
                disabled={disabled || config.keys.length === 1}
                onClick={() =>
                  onChange({
                    ...config,
                    keys: config.keys.filter((_, position) => position !== index),
                  })
                }
                className="flex h-10 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            {keyErrors[index] && (
              <p role="alert" className="text-xs leading-5 text-primary">
                {keyErrors[index]}
              </p>
            )}
          </div>
        ))}
      </section>
      <MissionLinkageAggregations
        inputs={ordered}
        config={config}
        onChange={onChange}
        disabled={disabled}
      />
      {inputs.length > 1 && (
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
                <div className="my-3 space-y-1 text-xs leading-5 text-muted">
                  <p>A: {base.name}</p>
                  <p>
                    B:{' '}
                    {ordered
                      .slice(1)
                      .map(input => input.name)
                      .join(' · ')}
                  </p>
                </div>

                <p className="mt-3 text-xs leading-5 text-muted">{option.description}</p>
              </label>
            ))}
          </div>
        </section>
      )}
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
