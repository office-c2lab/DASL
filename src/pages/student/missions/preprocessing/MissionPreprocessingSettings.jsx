import MissionPreprocessingColumnSummary from './MissionPreprocessingColumnSummary';
import { ChevronRight } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  preprocessingTools,
  roleOptions,
  typeOptions,
  getPreprocessingFilterOptions,
  getPreprocessingColumnType,
  createPreprocessingSettings,
} from './missionPreprocessing';

const methods = {
  missing: [
    { value: 'remove', label: '결측 행 제거' },
    { value: 'replace', label: '지정 값으로 대체' },
    { value: 'mean', label: '평균값으로 대체' },
    { value: 'median', label: '중앙값으로 대체' },
  ],
  outlier: [
    { value: 'check', label: '이상값 확인만' },
    { value: 'remove', label: '이상값 행 제거' },
    { value: 'cap', label: '경계값으로 대체' },
  ],
  duplicate: [
    { value: 'check', label: '중복 확인만' },
    { value: 'remove', label: '중복 제거 (첫 행 유지)' },
  ],
};
export default function MissionPreprocessingSettings({
  columns,
  settings,
  onChange,
  onApply,
  disabled,
  error,
  table,
  editingOperation,
  onCancelOperation,
}) {
  const columnType = getPreprocessingColumnType(table, settings.column);
  function select(label, field, options) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted">{label}</p>
        <CustomDropdown
          ariaLabel={label}
          value={settings[field]}
          options={options}
          onChange={value => onChange({ ...settings, [field]: value })}
          disabled={disabled}
          floating
        />
      </div>
    );
  }
  return (
    <aside
      aria-label="전처리 설정"
      className="flex min-h-[32rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-5 lg:min-h-0"
    >
      <h2 className="shrink-0 border-b border-border pb-5 text-base font-semibold text-text">
        전처리 설정
      </h2>
      <div
        tabIndex={0}
        aria-label="전처리 설정 스크롤 영역"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
      >
        <div aria-label="전처리 작업 선택" className="space-y-2 py-5">
          {preprocessingTools.map(item => (
            <button
              key={item.value}
              type="button"
              aria-pressed={settings.kind === item.value}
              onClick={() =>
                onChange(
                  createPreprocessingSettings(
                    item.value,
                    columns.includes(settings.column) ? settings.column : columns[0]
                  )
                )
              }
              className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 text-left text-xs transition-colors ${settings.kind === item.value ? 'border-primary bg-soft-blue text-primary' : 'border-border bg-surface text-text hover:bg-background'}`}
            >
              {item.label}
              <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="space-y-4 border-t border-border pt-5">
          {select(settings.kind === 'duplicate' ? '중복 판단 기준' : '대상 컬럼', 'column', [
            ...(settings.kind === 'duplicate' ? [{ value: '__all__', label: '전체 컬럼' }] : []),
            ...columns.map(column => ({ value: column, label: column })),
          ])}
          <MissionPreprocessingColumnSummary
            kind={settings.kind}
            table={table}
            column={settings.column}
            criterion={settings.criterion}
          />
          {settings.kind === 'role' && select('컬럼 역할', 'role', roleOptions)}
          {settings.kind === 'outlier' &&
            select('탐지 기준', 'criterion', [
              { value: 'iqr', label: 'IQR (사분위 범위)' },
              { value: 'zscore', label: 'Z-score (표준편차 3배)' },
            ])}
          {methods[settings.kind] &&
            select(
              '처리 방법',
              'method',
              methods[settings.kind].map(option => ({
                ...option,
                disabled:
                  settings.kind === 'missing' &&
                  ['mean', 'median'].includes(option.value) &&
                  !['integer', 'real'].includes(columnType),
              }))
            )}
          {settings.kind === 'type' && select('변경할 유형', 'type', typeOptions)}
          {settings.kind === 'filter' &&
            select('조건', 'operator', getPreprocessingFilterOptions(columnType))}
          {(settings.kind === 'filter' ||
            (settings.kind === 'missing' && settings.method === 'replace')) && (
            <label className="block space-y-2 text-xs text-muted">
              <span>{settings.kind === 'filter' ? '조건 값' : '대체 값'}</span>
              <input
                value={settings.value}
                onChange={event => onChange({ ...settings, value: event.target.value })}
                disabled={disabled}
                placeholder={settings.kind === 'filter' ? '조건 값 입력' : '대체할 값 입력'}
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:bg-background"
              />
            </label>
          )}
        </div>
      </div>
      <div className="shrink-0 border-t border-border pt-4">
        {error && (
          <p role="alert" className="mb-3 max-h-20 overflow-y-auto text-xs leading-5 text-primary">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={disabled || !columns.length}
          onClick={onApply}
          className="min-h-10 w-full cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
        >
          {editingOperation ? '작업 수정 적용' : '전처리 적용'}
        </button>
        {editingOperation && (
          <button
            type="button"
            onClick={onCancelOperation}
            disabled={disabled}
            className="mt-2 min-h-9 w-full cursor-pointer rounded-lg border border-border text-xs text-muted hover:bg-background disabled:cursor-not-allowed"
          >
            작업 수정 취소
          </button>
        )}
      </div>
    </aside>
  );
}
