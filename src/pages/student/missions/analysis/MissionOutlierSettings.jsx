import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
export default function MissionOutlierSettings({ columns, allowedColumns, onColumns, disabled }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2 sm:w-1/2">
        <p className="text-sm text-muted">분석 대상 컬럼</p>
        <CustomDropdown
          ariaLabel="분석 대상 컬럼"
          value={columns[0] ?? ''}
          options={allowedColumns}
          onChange={value => onColumns([value])}
          disabled={disabled}
          placeholder="컬럼 선택"
        />
      </div>
      <p className="text-xs leading-5 text-muted">
        사분위수 범위(IQR)의 1.5배를 기준으로 이상값 후보를 확인합니다. 기존 데이터는 변경하지
        않습니다.
      </p>
    </div>
  );
}
