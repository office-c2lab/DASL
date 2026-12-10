import { useMemo, useState } from 'react';
import MissionPreprocessingColumnSummary from './MissionPreprocessingColumnSummary';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  preprocessingTools,
  isMissingValue,
  roleOptions,
  typeOptions,
  getPreprocessingFilterOptions,
  getPreprocessingColumnType,
  createPreprocessingSettings,
} from './missionPreprocessing';

const toolGroups = [
  { title: '데이터 구조 설정', tools: ['role', 'type'] },
  { title: '데이터 품질 개선', tools: ['missing', 'outlier', 'duplicate'] },
  { title: '분석 대상 설정', tools: ['filter'] },
];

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
  onReset,
  resetDisabled,
  disabled,
  error,
  table,
  editingOperation,
  onCancelOperation,
}) {
  const [detailOpen, setDetailOpen] = useState(false);
  const showDetail = detailOpen || editingOperation;
  const selectedTool = preprocessingTools.find(tool => tool.value === settings.kind);
  function closeDetail() {
    if (editingOperation) onCancelOperation();
    setDetailOpen(false);
  }
  const missingColumnCount = useMemo(
    () =>
      table.columns.filter((_, index) => table.rows.some(row => isMissingValue(row[index]))).length,
    [table.columns, table.rows]
  );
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
      {showDetail ? (
        <header className="mb-5 shrink-0 border-b border-border pb-5">
          <button
            type="button"
            onClick={closeDetail}
            className="mb-4 inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
          >
            <ChevronLeft size={16} aria-hidden="true" />
            전처리 설정
          </button>
          <h2 className="text-base font-semibold text-text">{selectedTool.label}</h2>
          <p className="mt-3 text-sm leading-5 text-pretty break-keep text-muted">
            {selectedTool.description}
          </p>
        </header>
      ) : (
        <h2 className="mb-5 shrink-0 border-b border-border pb-5 text-base font-semibold text-text">
          전처리 설정
        </h2>
      )}
      <div
        tabIndex={0}
        aria-label="전처리 설정 스크롤 영역"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
      >
        {!showDetail ? (
          <div aria-label="전처리 작업 선택" className="space-y-3 pb-5">
            {toolGroups.map(group => (
              <section key={group.title} aria-label={group.title}>
                <h3 className="mb-2 text-xs font-medium text-muted">{group.title}</h3>
                <div className="space-y-2">
                  {group.tools.map(value => {
                    const item = preprocessingTools.find(tool => tool.value === value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          onChange(
                            createPreprocessingSettings(
                              item.value,
                              columns.includes(settings.column) ? settings.column : columns[0]
                            )
                          );
                          setDetailOpen(true);
                        }}
                        className={`flex min-h-13 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 border-border bg-surface text-text hover:bg-background`}
                      >
                        <span>{item.label}</span>
                        <span className="ml-auto inline-flex shrink-0 items-center gap-2">
                          {item.value === 'missing' && missingColumnCount > 0 && (
                            <span className="text-xs text-primary tabular-nums">
                              {missingColumnCount.toLocaleString('ko-KR')}개 컬럼
                            </span>
                          )}
                          <ChevronRight
                            size={15}
                            className="shrink-0 text-muted"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="space-y-4 pb-5">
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
        )}
      </div>
      <div className="shrink-0 border-t border-border pt-4">
        {error && (
          <p role="alert" className="mb-3 max-h-20 overflow-y-auto text-xs leading-5 text-primary">
            {error}
          </p>
        )}
        {showDetail && (
          <button
            type="button"
            disabled={disabled || !columns.length}
            onClick={onApply}
            className="min-h-10 w-full cursor-pointer rounded-full bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-muted"
          >
            {editingOperation ? '작업 수정 적용' : '전처리 적용'}
          </button>
        )}
        {editingOperation && (
          <button
            type="button"
            onClick={closeDetail}
            disabled={disabled}
            className="mt-2 min-h-9 w-full cursor-pointer rounded-lg border border-border text-xs text-muted hover:bg-background disabled:cursor-not-allowed"
          >
            작업 수정 취소
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          disabled={resetDisabled}
          className={`${showDetail ? 'mt-3 ' : ''}min-h-9 w-full cursor-pointer rounded-lg border border-border px-3 text-xs text-muted hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:text-disabled`}
        >
          원본으로 초기화
        </button>
      </div>
    </aside>
  );
}
