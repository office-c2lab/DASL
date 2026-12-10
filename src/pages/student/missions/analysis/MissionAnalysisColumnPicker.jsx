import CustomDropdown from '../../../../components/dropdown/CustomDropdown';

export default function MissionAnalysisColumnPicker({
  label,
  options,
  value,
  onChange,
  disabled,
  emptyHint,
}) {
  return (
    <div className="min-w-0 space-y-2">
      <p className="text-sm text-muted">{label}</p>
      <CustomDropdown
        multiple
        ariaLabel={label}
        options={options}
        value={value}
        onChange={onChange}
        disabled={disabled || !options.length}
        placeholder="컬럼 선택 (다중 선택 가능)"
      />
      {!value.length && emptyHint && <p className="text-xs leading-5 text-muted">{emptyHint}</p>}
    </div>
  );
}
