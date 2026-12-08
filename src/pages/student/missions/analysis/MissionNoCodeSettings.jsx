import {
  ChartColumn,
  ChartNoAxesColumn,
  ChartLine,
  ListTree,
  ChartScatter,
  ScanSearch,
  Check,
} from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { noCodeAnalysisTypes, noCodeColumns } from './missionNoCodeAnalysis';

const icons = {
  basic: ChartColumn,
  distribution: ChartNoAxesColumn,
  trend: ChartLine,
  regional: ListTree,
  correlation: ChartScatter,
  outlier: ScanSearch,
};
export default function MissionNoCodeSettings({
  target,
  type,
  columns,
  dimension,
  allowedColumns,
  onType,
  onColumns,
  onDimension,
  disabled,
}) {
  const all = noCodeColumns(target);
  const periods = all.filter(
    column =>
      /연도|년도|년월|날짜|일자|일시|year|date|month/i.test(column) ||
      (target.source.types?.[column] ?? target.source.columnTypes?.[column]) === 'date'
  );
  const select = (label, value, options, onChange, placeholder) => (
    <div className="min-w-0 space-y-2">
      <p className="text-sm text-muted">{label}</p>
      <CustomDropdown
        ariaLabel={label}
        value={value}
        options={options.map(option =>
          typeof option === 'string' ? { value: option, label: option } : option
        )}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        floating
      />
    </div>
  );
  return (
    <div className="space-y-5">
      <fieldset className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        <legend className="sr-only">분석 유형 선택</legend>
        {noCodeAnalysisTypes.map(item => {
          const Icon = icons[item.id];
          const active = type === item.id;
          return (
            <label
              key={item.id}
              className={`relative flex min-h-24 min-w-0 cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3 ${active ? 'border-primary bg-soft-blue' : 'border-border bg-surface'} ${disabled ? 'cursor-not-allowed' : ''}`}
            >
              <input
                type="radio"
                name="analysis-type"
                aria-label={item.label}
                checked={active}
                disabled={disabled}
                onChange={() => onType(item.id)}
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <span
                className={`flex items-center justify-between ${active ? 'text-primary' : 'text-muted'}`}
              >
                <Icon size={16} aria-hidden="true" />
                {active && <Check size={13} aria-hidden="true" />}
              </span>
              <span className={`text-sm font-medium ${active ? 'text-primary' : 'text-text'}`}>
                {item.label}
              </span>
              <span className="text-xs leading-5 text-muted">{item.description}</span>
            </label>
          );
        })}
      </fieldset>
      <div className="border-t border-border pt-4">
        {type === 'basic' ? (
          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-medium text-text">분석 컬럼</legend>
            {allowedColumns.map(column => (
              <label key={column} className="flex items-center gap-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={columns.includes(column)}
                  disabled={disabled}
                  onChange={event =>
                    onColumns(
                      event.target.checked
                        ? [...columns, column]
                        : columns.filter(item => item !== column)
                    )
                  }
                  className="accent-primary"
                />
                {column}
              </label>
            ))}
            {!allowedColumns.length && (
              <p className="text-sm text-muted">분석 가능한 숫자 컬럼이 없습니다.</p>
            )}
          </fieldset>
        ) : type === 'correlation' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {select(
              '지표 X',
              columns[0] ?? '',
              allowedColumns.map(column => ({
                value: column,
                label: column,
                disabled: column === columns[1],
              })),
              value => onColumns([value, columns[1] ?? '']),
              '첫 번째 지표 선택'
            )}
            {select(
              '지표 Y',
              columns[1] ?? '',
              allowedColumns.map(column => ({
                value: column,
                label: column,
                disabled: column === columns[0],
              })),
              value => onColumns([columns[0] ?? '', value]),
              '두 번째 지표 선택'
            )}
          </div>
        ) : type === 'trend' || type === 'regional' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {select(
              type === 'trend' ? '기간 컬럼' : '지역 컬럼',
              dimension,
              type === 'trend' ? periods : all,
              onDimension,
              '기준 컬럼 선택'
            )}
            {select(
              '분석 값',
              columns[0] ?? '',
              allowedColumns,
              value => onColumns([value]),
              '숫자 컬럼 선택'
            )}
          </div>
        ) : (
          select(
            '분석 컬럼',
            columns[0] ?? '',
            type === 'distribution' ? all : allowedColumns,
            value => onColumns([value]),
            '대상 컬럼 선택'
          )
        )}
      </div>
    </div>
  );
}
