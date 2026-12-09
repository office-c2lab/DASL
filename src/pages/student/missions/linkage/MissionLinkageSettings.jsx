import MissionLinkageDatasets from './MissionLinkageDatasets';
import MissionLinkageKeys from './MissionLinkageKeys';
import MissionLinkageConditionPreview from './MissionLinkageConditionPreview';
import MissionLinkageAggregations from './MissionLinkageAggregations';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { linkageJoinOptions } from './missionLinkageEngine';

const titleClass = 'text-sm font-semibold text-text';

export default function MissionLinkageSettings({
  missionId,
  inputs,
  config,
  onChange,
  disabled,
  preview,
  datasetChoices,
  onTargetChange,
  onDatasetSelection,
}) {
  const base = inputs.find(input => input.id === config.baseDatasetId) ?? inputs[0];
  const ordered = [base, ...inputs.filter(input => input.id !== base.id)];
  return (
    <div>
      <MissionLinkageDatasets
        missionId={missionId}
        inputs={inputs}
        config={config}
        onChange={onChange}
        disabled={disabled}
        datasetChoices={datasetChoices}
        onTargetChange={onTargetChange}
        onDatasetSelection={onDatasetSelection}
      />
      <MissionLinkageKeys inputs={inputs} config={config} onChange={onChange} disabled={disabled} />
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
                className={`relative flex min-h-19 items-center gap-4 rounded-xl border px-4 py-3 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${config.joinType === option.value ? 'border-primary bg-soft-blue' : 'border-border bg-surface'}`}
              >
                <div aria-hidden="true" className="relative h-10 w-16 shrink-0">
                  <div
                    className={`absolute left-0 size-10 rounded-full border border-disabled ${option.value === 'left' ? 'bg-light-blue/50' : 'bg-surface'}`}
                  />
                  <div className="absolute left-6 size-10 rounded-full border border-disabled bg-surface" />
                  <div className="absolute left-6 size-10 overflow-hidden rounded-full">
                    <div className="absolute -left-6 size-10 rounded-full bg-primary" />
                  </div>
                  <span className="absolute top-3.5 left-2 text-[8px] text-muted">A</span>
                  <span className="absolute top-3.5 right-2 text-[8px] text-muted">B</span>
                </div>
                <span className="min-w-0 flex-1 space-y-1">
                  <span
                    className={`block text-sm font-medium ${config.joinType === option.value ? 'text-primary' : 'text-text'}`}
                  >
                    {option.label}
                  </span>
                  <span className="block text-xs text-muted">{option.sql}</span>
                </span>
                <SelectionCheckbox
                  type="radio"
                  name="linkage-join-type"
                  aria-label={option.label}
                  aria-description={option.description}
                  className="scale-75"
                  checked={config.joinType === option.value}
                  disabled={disabled}
                  onChange={() => onChange({ ...config, joinType: option.value })}
                />
              </label>
            ))}
          </div>
        </section>
      )}
      <MissionLinkageConditionPreview inputs={inputs} config={config} preview={preview} />
    </div>
  );
}
