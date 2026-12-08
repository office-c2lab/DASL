import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import MissionSourceData from '../shared/MissionSourceData';

export default function MissionLinkageSourceData({ inputs, datasetId, onDatasetChange }) {
  const dataset = inputs.find(input => input.id === datasetId) ?? inputs[0];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 pt-4">
      <div className="w-full shrink-0 sm:w-80">
        <CustomDropdown
          ariaLabel="연계 대상 데이터셋 선택"
          value={dataset.id}
          options={inputs.map(input => ({ value: input.id, label: input.name }))}
          onChange={onDatasetChange}
          floating
        />
      </div>
      <MissionSourceData datasetName={dataset.name} dataLabel="연계 대상 데이터" source={dataset} />
    </div>
  );
}
