import { useState } from 'react';
import { CircleHelp, Info, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { getLinkageColumnOptions, updateLinkageKeyColumn } from './missionLinkageColumns';
import { getLinkageConnectionState, getLinkageMeaningWarnings } from './missionLinkageKeyPreview';
import MissionLinkageKeyConnections from './MissionLinkageKeyConnections';
import MissionLinkageKeyGuideDialog from './MissionLinkageKeyGuideDialog';

export default function MissionLinkageKeys({ inputs, config, onChange, disabled }) {
  const [guideOpen, setGuideOpen] = useState(false);
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  const targets = ordered.slice(1);
  const conditions = config.keys.map((key, index) => ({
    key,
    index,
    connection: getLinkageConnectionState(ordered, config, index),
    warning: getLinkageMeaningWarnings(ordered, key).length > 0,
  }));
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
  function field(input, key, index, baseField = false) {
    return (
      <div
        role="group"
        aria-label={
          baseField
            ? `연결 기준 ${index + 1} 기준 데이터셋`
            : `연결 기준 ${index + 1} 연계 대상 ${input.name}`
        }
        className="min-w-0 space-y-2"
      >
        <p title={input.name} className="truncate text-sm text-muted">
          {input.name}
        </p>
        <CustomDropdown
          ariaLabel={`${index + 1}번 연결 기준 ${input.name}`}
          value={baseField ? key.baseColumn : key.targets?.[input.id]}
          selectedLabel={(baseField ? key.baseColumn : key.targets?.[input.id]) || undefined}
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
  }
  return (
    <section aria-label="연결 기준" className="space-y-3 border-b border-border py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연결 기준</h2>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg text-xs text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          연결 기준 안내 <CircleHelp size={13} aria-hidden="true" />
        </button>
      </div>
      <div aria-label="공통 연결 구조" className="min-w-0">
        <div className={`min-w-0 space-y-4 ${targets.length ? '' : 'max-w-sm'}`}>
          {conditions.map(({ key, index, connection }) => (
            <div key={key.id} className="space-y-2">
              {conditions.length > 1 && (
                <h3 className="text-xs text-muted">연결 기준 {index + 1}</h3>
              )}
              <div
                className={
                  targets.length
                    ? 'grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)_1.5rem] items-stretch sm:grid-cols-[minmax(0,1fr)_4rem_minmax(0,1fr)_1.5rem]'
                    : 'flex items-center gap-2'
                }
              >
                <div className="min-w-0 flex-1 self-center">{field(base, key, index, true)}</div>
                {targets.length > 0 && (
                  <>
                    <div className="pointer-events-none relative z-10 grid translate-y-3.5">
                      <MissionLinkageKeyConnections
                        connections={connection.connections}
                        state={connection.state}
                        completeLabel="값 일치"
                      />
                    </div>
                    <div className="space-y-3">
                      {targets.map(input => (
                        <div key={input.id}>{field(input, key, index)}</div>
                      ))}
                    </div>
                  </>
                )}
                <div className="flex translate-y-3.5 items-center justify-end">
                  <button
                    type="button"
                    aria-label={`${index + 1}번 연결 기준 삭제`}
                    title={
                      conditions.length === 1
                        ? '최소 한 개의 연결 기준이 필요합니다.'
                        : '연결 기준 삭제'
                    }
                    disabled={disabled || conditions.length === 1}
                    onClick={() =>
                      onChange({
                        ...config,
                        keys: config.keys.filter((_, position) => position !== index),
                      })
                    }
                    className="flex size-6 cursor-pointer items-center justify-center text-muted hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
              {connection.state === 'invalid' && connection.error && (
                <p role="alert" className="text-xs leading-5 text-primary">
                  조건 {index + 1}: {connection.error}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={addKey}
          disabled={disabled}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1 text-xs text-primary disabled:cursor-not-allowed disabled:text-disabled"
        >
          <Plus size={13} aria-hidden="true" />
          연결 기준 추가
        </button>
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
      {guideOpen && <MissionLinkageKeyGuideDialog onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
