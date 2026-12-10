import { ArrowLeft } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { changeLinkageBase } from './missionLinkageEngine';

export default function MissionLinkageDatasets({
  inputs,
  config,
  onChange,
  disabled,
  datasetChoices,
  onTargetChange,
}) {
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const targets = inputs.filter(input => input.id !== base.id);
  const ordered = [base, ...targets];
  const choices = (datasetChoices ?? inputs.map(dataset => ({ dataset, allowed: true }))).filter(
    ({ dataset }) => inputs.some(input => input.id === dataset.id)
  );
  return (
    <section aria-label="연계 데이터셋" className="space-y-3 border-b border-border py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연계 데이터셋</h2>
        <p aria-live="polite" className="text-xs text-muted tabular-nums">
          {inputs.length}개 데이터셋
        </p>
      </div>
      <div
        aria-label="연계 데이터셋 배치 스크롤 영역"
        tabIndex={0}
        className="-mx-1 min-w-0 overflow-x-auto overscroll-contain p-1"
      >
        <div
          className={`grid items-end gap-3 ${targets.length ? '' : 'max-w-sm'}`}
          style={{
            gridTemplateColumns: targets.length
              ? `minmax(12rem, 1fr) 1rem repeat(${targets.length}, minmax(12rem, 1fr))`
              : 'minmax(12rem, 1fr)',
            minWidth: targets.length
              ? `calc(${inputs.length} * 12rem + 1rem + ${inputs.length} * 0.75rem)`
              : '12rem',
          }}
        >
          <div data-dataset-card="A" className="min-w-0 space-y-2">
            <h3 className="text-sm font-normal text-muted">기준 데이터셋 · A</h3>
            <CustomDropdown
              ariaLabel="기준 데이터셋"
              value={base.id}
              options={inputs.map(input => ({ value: input.id, label: input.name }))}
              onChange={id => onChange(changeLinkageBase(config, id))}
              disabled={disabled}
              className="w-full [&>button]:h-10 [&>button]:rounded-full [&>button]:bg-surface"
              floating
            />
          </div>
          {targets.length > 0 && (
            <>
              <div
                aria-hidden="true"
                className="flex h-10 items-center justify-center text-disabled"
              >
                <ArrowLeft size={14} />
              </div>
              <div role="list" aria-label="연계 대상 데이터셋 목록" className="contents">
                {targets.map((input, index) => (
                  <div
                    role="listitem"
                    key={input.id}
                    data-dataset-card={String.fromCharCode(66 + index)}
                    className="min-w-0 space-y-2"
                    style={{ gridColumn: index + 3, gridRow: 1 }}
                  >
                    <h3 className="text-sm font-normal text-muted">
                      연계 대상 · {String.fromCharCode(66 + index)}
                    </h3>
                    <CustomDropdown
                      ariaLabel={`연계 대상 데이터셋 ${String.fromCharCode(66 + index)}`}
                      value={input.id}
                      options={choices.map(({ dataset, allowed }) => {
                        const occupied = ordered.findIndex(
                          item => item.id === dataset.id && item.id !== input.id
                        );
                        const reason =
                          occupied >= 0
                            ? `데이터셋 ${String.fromCharCode(65 + occupied)}에서 선택 중`
                            : !allowed
                              ? '전처리 미완료'
                              : '';
                        return {
                          value: dataset.id,
                          label: `${dataset.name}${reason ? ` · ${reason}` : ''}`,
                          disabled: Boolean(reason),
                        };
                      })}
                      onChange={id => {
                        if (id !== input.id) onTargetChange?.(input.id, id);
                      }}
                      disabled={disabled}
                      className="w-full [&>button]:h-10 [&>button]:rounded-lg [&>button]:bg-surface"
                      floating
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
