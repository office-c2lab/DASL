import { useState } from 'react';
import { Circle, CircleCheck, CircleHelp, CircleX, Plus, X } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { getLinkageColumnOptions, updateLinkageKeyColumn } from './missionLinkageColumns';
import { getLinkageConnectionState, linkageConnectionLabels } from './missionLinkageKeyPreview';
import MissionLinkageKeyConnections from './MissionLinkageKeyConnections';
import MissionLinkageKeyGuideDialog from './MissionLinkageKeyGuideDialog';

export default function MissionLinkageKeys({ inputs, config, onChange, disabled }) {
  const [guideOpen, setGuideOpen] = useState(false);
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  const targets = ordered.slice(1);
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
        {inputs.length > 1
          ? '각 데이터셋에서 같은 정보를 나타내는 컬럼을 선택해 주세요.'
          : '데이터를 집계할 기준 컬럼을 선택해 주세요.'}
      </p>
      {config.keys.map((key, index) => {
        const connection = getLinkageConnectionState(ordered, config, index);
        const StatusIcon =
          connection.state === 'complete'
            ? CircleCheck
            : connection.state === 'invalid'
              ? CircleX
              : Circle;
        const stateTextClass =
          connection.state === 'complete'
            ? 'text-primary'
            : connection.state === 'invalid'
              ? 'text-deep-blue'
              : 'text-muted';
        function columnSelect(input, column, baseField = false) {
          return (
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
          );
        }
        return (
          <section
            key={key.id}
            aria-label={`연결 기준 ${index + 1}`}
            className="space-y-4 rounded-xl border border-border p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium text-text">연결 기준 {index + 1}</h3>
              <div className="ml-auto flex items-center gap-2">
                <p
                  role="status"
                  className={`inline-flex items-center gap-1 text-xs ${stateTextClass}`}
                >
                  <StatusIcon size={13} aria-hidden="true" />
                  {linkageConnectionLabels[connection.state]}
                </p>
                {config.keys.length > 1 && (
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
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div
              aria-label={`${index + 1}번 연결 구조 스크롤 영역`}
              tabIndex={targets.length ? 0 : undefined}
              className="min-w-0 overflow-x-auto overscroll-contain pb-1"
            >
              <div
                className={`relative ${
                  targets.length
                    ? 'grid min-w-[32rem] grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)]'
                    : 'max-w-sm'
                }`}
              >
                <div
                  role="group"
                  aria-label="기준 데이터셋 A"
                  className="min-w-0 self-center space-y-3 rounded-xl border border-light-blue/50 bg-surface p-4"
                >
                  <p className="text-xs text-primary">기준 데이터셋 · A</p>
                  <p className="text-sm font-medium text-text">{base.name}</p>
                  <div className="space-y-3 border-t border-border pt-4">
                    <p className="text-sm text-muted">기준 컬럼</p>
                    {columnSelect(base, key.baseColumn, true)}
                  </div>
                </div>
                {targets.length > 0 && (
                  <>
                    <MissionLinkageKeyConnections
                      connections={connection.connections}
                      state={connection.state}
                    />
                    <div className="grid auto-rows-fr gap-3 self-center">
                      {targets.map((input, inputIndex) => {
                        const column = key.targets?.[input.id];
                        const status = connection.connections[inputIndex];
                        const Icon =
                          status.state === 'complete'
                            ? CircleCheck
                            : status.state === 'invalid'
                              ? CircleX
                              : Circle;
                        return (
                          <div
                            key={input.id}
                            role="group"
                            aria-label={`연계 대상 ${String.fromCharCode(66 + inputIndex)}`}
                            data-connection-state={status.state}
                            className="min-w-0 space-y-2 rounded-xl border border-border bg-surface p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs text-muted">
                                연계 대상 · {String.fromCharCode(66 + inputIndex)}
                              </p>
                              <span
                                title={status.error || linkageConnectionLabels[status.state]}
                                className={
                                  status.state === 'complete'
                                    ? 'text-primary'
                                    : status.state === 'invalid'
                                      ? 'text-deep-blue'
                                      : 'text-disabled'
                                }
                              >
                                <Icon size={13} aria-hidden="true" />
                                <span className="sr-only">
                                  {linkageConnectionLabels[status.state]}
                                </span>
                              </span>
                            </div>
                            <p className="text-sm font-medium text-text">{input.name}</p>
                            {columnSelect(input, column)}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
            {connection.state === 'invalid' && connection.error && (
              <p role="alert" className="text-xs leading-5 text-primary">
                {connection.error}
              </p>
            )}
          </section>
        );
      })}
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
