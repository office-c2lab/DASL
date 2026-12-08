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
      <MissionLinkageConditionPreview inputs={inputs} config={config} preview={preview} />
    </div>
  );
}
