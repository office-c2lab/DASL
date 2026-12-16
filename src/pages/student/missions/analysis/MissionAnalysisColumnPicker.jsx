import CustomDropdown from '../../../../components/dropdown/CustomDropdown';

export default function MissionAnalysisColumnPicker({ label, options, value, onChange, disabled }) {
  const selectedCount = options.filter(column => value.includes(column)).length;
  return (
    <section aria-label={label} className="min-w-0 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-text">{label}</h3>
        <span className="shrink-0 text-xs text-muted tabular-nums">
          {selectedCount}/{options.length}개
        </span>
      </div>
      <CustomDropdown
        ariaLabel={label}
        multiple
        value={value}
        options={options}
        onChange={onChange}
        disabled={disabled}
        selectedLabel={
          selectedCount === options.length && selectedCount > 0
            ? '전체 컬럼'
            : selectedCount
              ? options.filter(column => value.includes(column)).join(' · ')
              : undefined
        }
        placeholder="조회할 컬럼 선택"
        className="w-full min-w-0"
      />
    </section>
  );
}
