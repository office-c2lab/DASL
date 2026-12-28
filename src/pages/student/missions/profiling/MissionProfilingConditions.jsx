import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { profilingChecks } from './missionProfiling';

function CheckOption({ label, checked, indeterminate, onChange, disabled }) {
  return (
    <label
      className={`flex min-h-9 items-center gap-2.5 text-sm ${disabled ? 'text-disabled' : 'cursor-pointer text-text'}`}
    >
      <SelectionCheckbox
        checked={checked}
        indeterminate={indeterminate}
        onChange={onChange}
        disabled={disabled}
        aria-label={label}
      />
      <span>{label}</span>
    </label>
  );
}

export default function MissionProfilingConditions({
  availableColumns,
  selectedColumns,
  checks,
  hasNumeric,
  disabled,
  onColumnsChange,
  onChecksChange,
}) {
  const eligibleChecks = profilingChecks.filter(
    check => check.value !== 'statistics' || hasNumeric
  );
  return (
    <section aria-label="프로파일링 조건 설정" className="flex min-h-0 flex-col">
      <div className="flex min-h-0 flex-col gap-5 divide-y divide-border">
        <fieldset className="min-w-0 pb-4">
          <legend className="sr-only">분석 대상 컬럼</legend>
          <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted">
            <p className="font-medium">분석 대상 컬럼</p>
            <span className="tabular-nums" aria-label={`${selectedColumns.length}개 선택`}>
              {selectedColumns.length}개
            </span>
          </div>
          <div className="mb-2 border-b border-border pb-2">
            <CheckOption
              label="전체 컬럼"
              checked={selectedColumns.length === availableColumns.length}
              indeterminate={
                selectedColumns.length > 0 && selectedColumns.length < availableColumns.length
              }
              onChange={event => onColumnsChange(event.target.checked ? [...availableColumns] : [])}
              disabled={disabled}
            />
          </div>
          <div className="pr-1">
            {availableColumns.map(column => (
              <CheckOption
                key={column}
                label={column}
                checked={selectedColumns.includes(column)}
                onChange={event =>
                  onColumnsChange(
                    event.target.checked
                      ? [...selectedColumns, column]
                      : selectedColumns.filter(value => value !== column)
                  )
                }
                disabled={disabled}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className="min-w-0 pt-4">
          <legend className="sr-only">품질 점검 항목</legend>
          <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted">
            <p className="font-medium">품질 점검 항목</p>
            <span className="tabular-nums" aria-label={`${checks.length}개 선택`}>
              {checks.length}개
            </span>
          </div>
          <div className="mb-2 border-b border-border pb-2">
            <CheckOption
              label="전체 항목"
              checked={eligibleChecks.every(check => checks.includes(check.value))}
              indeterminate={checks.length > 0 && checks.length < eligibleChecks.length}
              onChange={event =>
                onChecksChange(event.target.checked ? eligibleChecks.map(check => check.value) : [])
              }
              disabled={disabled}
            />
          </div>
          {profilingChecks.map(check => (
            <CheckOption
              key={check.value}
              label={check.value === 'statistics' ? '기초통계 · 숫자형만' : check.label}
              checked={checks.includes(check.value)}
              onChange={event =>
                onChecksChange(
                  event.target.checked
                    ? [...checks, check.value]
                    : checks.filter(value => value !== check.value)
                )
              }
              disabled={disabled || (check.value === 'statistics' && !hasNumeric)}
            />
          ))}
        </fieldset>
      </div>
    </section>
  );
}
