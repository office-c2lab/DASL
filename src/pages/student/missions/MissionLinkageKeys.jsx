import { useState } from 'react';
import { Circle, CircleCheck, CircleHelp, CircleX, Info, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { getLinkageColumnOptions, updateLinkageKeyColumn } from './missionLinkageColumns';
import {
  getLinkageConnectionState,
  linkageConnectionLabels,
  getLinkageMeaningWarnings,
} from './missionLinkageKeyPreview';
import MissionLinkageKeyConnections from './MissionLinkageKeyConnections';
import MissionLinkageKeyGuideDialog from './MissionLinkageKeyGuideDialog';

function ColumnCard({ input, letter, base = false, state, error, children }) {
  const Icon = state === 'complete' ? CircleCheck : state === 'invalid' ? CircleX : Circle;
  return (
    <div
      role="group"
      aria-label={base ? '기준 데이터셋 A' : `연계 대상 ${letter}`}
      data-connection-state={state}
      className={`min-w-0 space-y-3 rounded-xl border bg-surface p-4 ${base ? 'self-center border-light-blue/50' : 'border-border'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs ${base ? 'text-primary' : 'text-muted'}`}>
          {base ? '기준 데이터셋' : '연계 대상'} · {letter}
        </p>
        <span
          className={`relative ${state === 'complete' ? 'text-primary' : state === 'invalid' ? 'text-deep-blue' : 'text-disabled'}`}
          title={error || linkageConnectionLabels[state]}
        >
          <Icon size={13} aria-hidden="true" />
          <span className="sr-only">{linkageConnectionLabels[state]}</span>
        </span>
      </div>
      <div className="flex h-10 items-center">
        <p title={input.name} className="line-clamp-2 text-sm font-medium text-text">
          {input.name}
        </p>
      </div>
      <div className="space-y-3 border-t border-border pt-4">
        <p className="text-sm text-muted">{base ? '기준 컬럼' : '연결 컬럼'}</p>
        {children}
      </div>
    </div>
  );
}

const combineState = states =>
  !states.length || states.includes('pending')
    ? states.includes('invalid')
      ? 'invalid'
      : 'pending'
    : states.includes('invalid')
      ? 'invalid'
      : 'complete';

export default function MissionLinkageKeys({ inputs, config, onChange, disabled }) {
  const [guideOpen, setGuideOpen] = useState(false);
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  const targets = ordered.slice(1);
  const conditions = config.keys.map((key, index) => ({
    key,
    index,
    connection: getLinkageConnectionState(ordered, config, index),
    base: getLinkageConnectionState([base], config, index),
    warning: getLinkageMeaningWarnings(ordered, key).length > 0,
  }));
  const groupState = combineState(conditions.map(item => item.connection.state));
  const connections = targets.map((input, index) => ({
    id: input.id,
    state: combineState(conditions.map(item => item.connection.connections[index].state)),
    error: conditions.map(item => item.connection.connections[index].error).find(Boolean) || '',
  }));
  const StatusIcon =
    groupState === 'complete' ? CircleCheck : groupState === 'invalid' ? CircleX : Circle;
  function addKey() {
    const next = {
      ...config,
      keys: [...config.keys, { id: crypto.randomUUID(), baseColumn: '', targets: {} }],
    };
    const index = next.keys.length - 1;
    const column = getLinkageColumnOptions(inputs, next, index, base.id).find(
      option => !option.disabled
    )?.value;
    onChange(column ? updateLinkageKeyColumn(inputs, next, index, base.id, column) : next);
  }
  function fields(input, baseField = false) {
    return (
      <div className="space-y-3">
        {conditions.map(({ key, index }) => {
          const column = baseField ? key.baseColumn : key.targets?.[input.id];
          return (
            <div key={key.id} className="space-y-2">
              <div className="flex h-7 items-center justify-between gap-2">
                <p className="text-xs text-muted">조건 {index + 1}</p>
                {baseField && config.keys.length > 1 && (
                  <button
                    type="button"
                    aria-label={`${index + 1}번 연결 기준 삭제`}
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...config,
                        keys: config.keys.filter((_, position) => position !== index),
                      })
                    }
                    className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed disabled:text-disabled"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <CustomDropdown
                ariaLabel={`${index + 1}번 연결 기준 ${input.name}`}
                value={column}
                placeholder={baseField ? '기준 컬럼 선택' : '연결할 컬럼 선택'}
                options={getLinkageColumnOptions(inputs, config, index, input.id)}
                onChange={value =>
                  onChange(updateLinkageKeyColumn(inputs, config, index, input.id, value))
                }
                disabled={disabled}
                className="[&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface"
                floating
              />
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <section aria-label="연결 기준" className="space-y-4 border-b border-border py-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연결 기준</h2>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs text-muted hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <CircleHelp size={14} aria-hidden="true" />
          연결 기준 안내
        </button>
      </div>
      <p className="text-sm leading-6 text-muted">
        각 데이터셋에서 같은 정보를 나타내는 컬럼을 선택해 주세요. 선택한 공통 조건을 모두 만족하는
        그룹끼리 연결합니다.
      </p>
      <section aria-label="공통 연결 조건" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-text">공통 연결 조건 {conditions.length}개</h3>
          <p
            role="status"
            className={`inline-flex items-center gap-1 text-xs ${groupState === 'complete' ? 'text-primary' : groupState === 'invalid' ? 'text-deep-blue' : 'text-muted'}`}
          >
            <StatusIcon size={13} aria-hidden="true" />
            {linkageConnectionLabels[groupState]}
          </p>
        </div>
        <div
          aria-label="공통 연결 구조 스크롤 영역"
          tabIndex={targets.length ? 0 : undefined}
          className="min-w-0 overflow-x-auto overscroll-contain pb-1"
        >
          <div
            className={`relative ${targets.length ? 'grid min-w-[32rem] grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]' : 'max-w-sm'}`}
          >
            <ColumnCard
              input={base}
              letter="A"
              base
              state={combineState(conditions.map(item => item.base.state))}
              error={conditions.map(item => item.base.error).find(Boolean)}
            >
              {fields(base, true)}
            </ColumnCard>
            {targets.length > 0 && (
              <>
                <MissionLinkageKeyConnections
                  connections={connections}
                  state={groupState}
                  completeLabel="조건 일치"
                />
                <div className="grid auto-rows-fr gap-3 self-center">
                  {targets.map((input, index) => (
                    <ColumnCard
                      key={input.id}
                      input={input}
                      letter={String.fromCharCode(66 + index)}
                      state={connections[index].state}
                      error={connections[index].error}
                    >
                      {fields(input)}
                    </ColumnCard>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        {conditions.some(item => item.warning) && (
          <div
            role="note"
            className="flex items-start gap-2 rounded-lg bg-background p-3 text-xs leading-5 text-muted"
          >
            <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>
              일부 연결 컬럼은 서로 다른 의미일 수 있습니다. 같은 대상을 나타내는 정보인지, 단위가
              같은지 확인해 주세요.
            </p>
          </div>
        )}
        {conditions
          .filter(item => item.connection.state === 'invalid' && item.connection.error)
          .map(item => (
            <p key={item.key.id} role="alert" className="text-xs leading-5 text-primary">
              조건 {item.index + 1}: {item.connection.error}
            </p>
          ))}
      </section>
      <button
        type="button"
        onClick={addKey}
        disabled={disabled}
        className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm text-primary hover:bg-soft-blue disabled:cursor-not-allowed disabled:text-disabled"
      >
        <Plus size={14} aria-hidden="true" />
        연결 기준 추가
      </button>
      {guideOpen && <MissionLinkageKeyGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
