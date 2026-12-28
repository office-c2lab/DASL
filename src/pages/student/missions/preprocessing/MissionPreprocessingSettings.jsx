import PanelCloseButton from '../../../../components/panels/PanelCloseButton';
import { panelTitleClass } from '../../../../layout/panelStyles';
import { useMemo, useState } from 'react';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';
import MissionPreprocessingColumnSummary from './MissionPreprocessingColumnSummary';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  preprocessingTools,
  isMissingValue,
  typeOptions,
  getPreprocessingColumnType,
  createPreprocessingSettings,
} from './missionPreprocessing';

const availableTools = ['missing', 'duplicate', 'type'];

const methods = {
  missing: [
    { value: 'remove', label: '결측 행 제거' },
    { value: 'replace', label: '지정 값으로 대체' },
    { value: 'mean', label: '평균값으로 대체' },
    { value: 'median', label: '중앙값으로 대체' },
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
  actions,
  completed = false,
}) {
  const [detailOpen, setDetailOpen] = useState(false);
  const supported = availableTools.includes(settings.kind);
  const showDetail = !completed && supported && (detailOpen || editingOperation);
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
  const numericColumn = ['integer', 'real'].includes(columnType);
  const selectionError =
    !columns.includes(settings.column) &&
    !(
      settings.column === '__all__' &&
      (settings.kind === 'duplicate' ||
        (editingOperation && settings.kind === 'missing' && settings.method === 'remove'))
    )
      ? settings.kind === 'duplicate'
        ? '중복 판단 기준을 선택해 주세요.'
        : '대상 컬럼을 선택해 주세요.'
      : settings.kind === 'type'
        ? typeOptions.some(option => option.value === settings.type)
          ? ''
          : '변경할 유형을 선택해 주세요.'
        : !methods[settings.kind]?.some(option => option.value === settings.method)
          ? '처리 방법을 선택해 주세요.'
          : settings.kind === 'missing' &&
              ['mean', 'median'].includes(settings.method) &&
              !numericColumn
            ? '평균·중앙값 대체는 숫자 컬럼에서 사용할 수 있습니다.'
            : settings.kind === 'missing' &&
                settings.method === 'replace' &&
                isMissingValue(settings.value)
              ? '대체할 값을 입력해 주세요.'
              : '';
  function applySelected() {
    if (disabled || selectionError) return;
    if (onApply() === true) setDetailOpen(false);
  }
  function renderTool(value) {
    const item = preprocessingTools.find(tool => tool.value === value);
    return (
      <button
        key={item.value}
        type="button"
        disabled={disabled || (editingOperation && !supported)}
        onClick={() => {
          onChange({
            ...createPreprocessingSettings(item.value),
            column: '',
            method: '',
            type: '',
          });
          setDetailOpen(true);
        }}
        className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-sm text-text hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{item.label}</span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-2">
          {item.value === 'missing' && missingColumnCount > 0 && (
            <span className="text-xs text-primary tabular-nums">
              {missingColumnCount.toLocaleString('ko-KR')}개 컬럼
            </span>
          )}
          <ChevronRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
        </span>
      </button>
    );
  }
  function select(label, field, options) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted">{label}</p>
        <CustomDropdown
          ariaLabel={label}
          value={settings[field]}
          options={options}
          onChange={value => {
            const next = { ...settings, [field]: value };
            if (
              field === 'column' &&
              settings.kind === 'missing' &&
              ['mean', 'median'].includes(settings.method) &&
              !['integer', 'real'].includes(getPreprocessingColumnType(table, value))
            )
              next.method = '';
            onChange(next);
          }}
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
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={closeDetail}
              className="mb-4 inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              작업 선택
            </button>
            <PanelCloseButton ariaLabel="전처리 패널 닫기" />
          </div>
          <h2 className={panelTitleClass}>{selectedTool.label}</h2>
          <p className="mt-3 text-sm leading-5 text-pretty break-keep text-muted">
            {selectedTool.description}
          </p>
        </header>
      ) : (
        <header className="mb-5 flex shrink-0 items-center justify-between gap-2 border-b border-border pb-5">
          <h2 className={panelTitleClass}>전처리 설정</h2>
          <PanelCloseButton ariaLabel="전처리 패널 닫기" />
        </header>
      )}
      <div
        tabIndex={0}
        aria-label="전처리 설정 스크롤 영역"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
      >
        {!showDetail ? (
          <div aria-label="전처리 작업 선택" className="space-y-5 pb-5">
            <p className="text-xs leading-6 text-muted">
              {completed
                ? '적용된 결과는 중앙에서 확인할 수 있습니다.'
                : '처리할 작업을 선택하세요. 적용한 결과는 중앙에서 확인할 수 있습니다.'}
            </p>
            <section aria-label="기본 작업" className="space-y-2">
              {availableTools.map(renderTool)}
            </section>
            <button
              type="button"
              onClick={onReset}
              disabled={resetDisabled}
              className="min-h-9 w-full cursor-pointer rounded-lg border border-border px-3 text-xs text-muted hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:text-disabled"
            >
              원본으로 초기화
            </button>
          </div>
        ) : (
          <div className="space-y-4 pb-5">
            {select(settings.kind === 'duplicate' ? '중복 판단 기준' : '대상 컬럼', 'column', [
              ...(settings.kind === 'duplicate' ||
              (editingOperation && settings.kind === 'missing' && settings.column === '__all__')
                ? [{ value: '__all__', label: '전체 컬럼' }]
                : []),
              ...columns.map(column => ({ value: column, label: column })),
            ])}
            <MissionPreprocessingColumnSummary
              kind={settings.kind}
              table={table}
              column={settings.column}
              criterion={settings.criterion}
            />
            {methods[settings.kind] &&
              select(
                '처리 방법',
                'method',
                methods[settings.kind].map(option => ({
                  ...option,
                  disabled:
                    settings.kind === 'missing' &&
                    ['mean', 'median'].includes(option.value) &&
                    !numericColumn,
                }))
              )}
            {settings.kind === 'type' && select('변경할 유형', 'type', typeOptions)}
            {settings.kind === 'missing' && settings.method === 'replace' && (
              <label className="block space-y-2 text-xs text-muted">
                <span>대체 값</span>
                <input
                  value={settings.value}
                  onChange={event => onChange({ ...settings, value: event.target.value })}
                  disabled={disabled}
                  placeholder="대체할 값 입력"
                  className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:bg-background"
                />
              </label>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-border pt-4">
        {editingOperation && !supported && (
          <p role="status" className="mb-3 text-xs leading-5 text-muted">
            이전 작업의 편집을 취소한 뒤 새 작업을 선택해 주세요.
          </p>
        )}
        {error && (
          <p role="alert" className="mb-3 max-h-20 overflow-y-auto text-xs leading-5 text-primary">
            {error}
          </p>
        )}
        {showDetail && (
          <div className="space-y-3">
            {selectionError && (
              <p role="status" className="text-xs leading-5 text-muted">
                {selectionError}
              </p>
            )}
            <button
              type="button"
              disabled={disabled || !columns.length || Boolean(selectionError)}
              onClick={applySelected}
              className={`${primaryButtonClass} w-full`}
            >
              {editingOperation ? '작업 수정 적용' : '적용'}
            </button>
          </div>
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
        {!showDetail && actions}
      </div>
    </aside>
  );
}
