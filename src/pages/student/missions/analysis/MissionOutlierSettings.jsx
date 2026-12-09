import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { getOutlierSettings, outlierMethodOptions } from './missionOutlierAnalysis';

export default function MissionOutlierSettings({
  columns,
  allowedColumns,
  onColumns,
  settings,
  onChange,
  disabled,
}) {
  const config = getOutlierSettings(settings);
  const patch = change => onChange({ ...config, ...change });
  const input = (label, key, placeholder) => (
    <label className="min-w-0 space-y-2">
      <span className="block text-sm text-muted">{label}</span>
      <input
        aria-label={label}
        inputMode="decimal"
        value={config[key]}
        disabled={disabled}
        onChange={event => patch({ [key]: event.target.value })}
        placeholder={placeholder}
        className="h-9 w-full min-w-0 rounded-full border border-border bg-surface px-3 text-sm text-text outline-primary disabled:bg-background disabled:text-disabled"
      />
    </label>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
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
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-muted">탐색 방법</p>
          <CustomDropdown
            ariaLabel="탐색 방법"
            value={config.method}
            options={outlierMethodOptions}
            onChange={method => patch({ method })}
            disabled={disabled}
          />
        </div>
      </div>
      {config.method === 'zscore' && (
        <>
          <div className="sm:w-1/2">{input('Z-score 기준', 'threshold', '예: 3')}</div>
          <p className="text-xs leading-5 text-muted">
            유효 값 전체의 평균·표준편차로 계산한 Z-score의 절댓값이 기준을 초과하는 값을
            확인합니다.
          </p>
        </>
      )}
      {config.method === 'range' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {input('범위 최솟값', 'lower', '최솟값 입력')}
            {input('범위 최댓값', 'upper', '최댓값 입력')}
          </div>
          <p className="text-xs leading-5 text-muted">
            최솟값 미만 또는 최댓값 초과인 값을 확인합니다.
          </p>
        </>
      )}
      {config.method === 'iqr' && (
        <p className="text-xs leading-5 text-muted">
          사분위수 범위의 1.5배를 기준으로 이상값을 확인합니다.
        </p>
      )}
      <p className="text-xs leading-5 text-muted">
        기존 데이터를 변경하지 않고 이상값 후보를 확인합니다.
      </p>
    </div>
  );
}
