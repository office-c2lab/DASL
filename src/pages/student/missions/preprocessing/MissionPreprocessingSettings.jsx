import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import PanelCloseButton from '../../../../components/panels/PanelCloseButton';
import { panelTitleClass } from '../../../../layout/panelStyles';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  createPreprocessingSettings,
  getPreprocessingColumnType,
  getPreprocessingDuplicateRows,
  isMissingValue,
  typeOptions,
} from './missionPreprocessing';

const missingMethods = [
  { value: 'remove', label: '결측값이 있는 행 제거' },
  { value: 'replace', label: '지정 값으로 대체' },
  { value: 'mean', label: '평균값으로 대체' },
  { value: 'median', label: '중앙값으로 대체' },
];
const actionClass = `${primaryButtonClass} w-full transition-colors`;
const countClass = count =>
  `inline-flex min-w-10 shrink-0 items-center justify-center rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${count ? 'bg-soft-blue text-primary' : 'bg-background text-muted'}`;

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
}) {
  const [missingDraft, setMissingDraft] = useState(() =>
    createPreprocessingSettings('missing', '__all__')
  );
  const [typeDraft, setTypeDraft] = useState(() => ({
    ...createPreprocessingSettings('type'),
    type: '',
  }));
  const missing = editingOperation && settings.kind === 'missing' ? settings : missingDraft;
  const type = editingOperation && settings.kind === 'type' ? settings : typeDraft;
  const missingRows = useMemo(
    () => table.rows.filter(row => row.some(isMissingValue)).length,
    [table.rows]
  );
  const duplicates = useMemo(() => getPreprocessingDuplicateRows(table, '__all__').length, [table]);
  const blocked = kind => disabled || (editingOperation && settings.kind !== kind);
  function updateMissing(patch) {
    const next = { ...missing, ...patch };
    if (editingOperation) onChange(next);
    else setMissingDraft(next);
  }
  function updateType(patch) {
    const next = { ...type, ...patch };
    if (editingOperation) onChange(next);
    else setTypeDraft(next);
  }
  const numericOnly = ['mean', 'median'].includes(missing.method);
  const missingColumns = columns.map(column => ({
    value: column,
    label: column,
    disabled:
      numericOnly && !['integer', 'real'].includes(getPreprocessingColumnType(table, column)),
  }));
  const missingColumnValid =
    missing.method === 'remove' ||
    (columns.includes(missing.column) &&
      (!numericOnly ||
        ['integer', 'real'].includes(getPreprocessingColumnType(table, missing.column))));
  return (
    <aside
      aria-label="전처리 설정"
      className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className={panelTitleClass}>전처리 설정</h2>
        <PanelCloseButton ariaLabel="전처리 패널 닫기" />
      </header>
      <div
        tabIndex={0}
        aria-label="전처리 설정 스크롤 영역"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 [scrollbar-gutter:stable]"
      >
        <div className="divide-y divide-border">
          <section aria-label="결측값 처리" className="space-y-3 pb-5">
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-text">결측값 처리</h3>
              <span className={countClass(missingRows)}>
                {missingRows.toLocaleString('ko-KR')}건
              </span>
            </header>
            <CustomDropdown
              ariaLabel="결측값 처리 방법"
              value={missing.method}
              options={missingMethods}
              disabled={blocked('missing')}
              onChange={method =>
                updateMissing({
                  method,
                  column:
                    method === 'remove'
                      ? '__all__'
                      : missing.column === '__all__'
                        ? ''
                        : missing.column,
                })
              }
            />
            {missing.method !== 'remove' && (
              <CustomDropdown
                ariaLabel="결측값 처리 대상 컬럼"
                placeholder="대상 컬럼 선택"
                value={missing.column}
                options={missingColumns}
                disabled={blocked('missing')}
                onChange={column => updateMissing({ column })}
              />
            )}
            {missing.method === 'replace' && (
              <input
                aria-label="결측값 대체 값"
                value={missing.value}
                onChange={event => updateMissing({ value: event.target.value })}
                disabled={blocked('missing')}
                placeholder="대체할 값 입력"
                className="h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text transition-colors placeholder:text-disabled hover:border-light-blue focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-disabled"
              />
            )}
            <button
              type="button"
              className={actionClass}
              disabled={
                blocked('missing') ||
                !missingRows ||
                !missingColumnValid ||
                (missing.method === 'replace' && isMissingValue(missing.value))
              }
              onClick={() =>
                onApply({
                  ...missing,
                  column: missing.method === 'remove' ? '__all__' : missing.column,
                })
              }
            >
              결측값 처리
            </button>
          </section>
          <section aria-label="중복값 처리" className="space-y-3 py-5">
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-text">중복값 처리</h3>
              <span className={countClass(duplicates)}>{duplicates.toLocaleString('ko-KR')}건</span>
            </header>
            <button
              type="button"
              className={actionClass}
              disabled={blocked('duplicate') || !duplicates}
              onClick={() =>
                onApply({ ...createPreprocessingSettings('duplicate'), method: 'remove' })
              }
            >
              중복 행 제거
            </button>
          </section>
          <section aria-label="데이터 유형 변경" className="space-y-3 py-5">
            <h3 className="text-sm font-semibold text-text">데이터 유형 변경</h3>
            <CustomDropdown
              ariaLabel="유형 변경 대상 컬럼"
              placeholder="대상 컬럼 선택"
              value={type.column}
              options={columns.map(column => ({ value: column, label: column }))}
              disabled={blocked('type')}
              onChange={column => updateType({ column })}
            />
            <CustomDropdown
              ariaLabel="변경할 유형"
              placeholder="변경 유형 선택"
              value={type.type}
              options={typeOptions}
              disabled={blocked('type')}
              onChange={value => updateType({ type: value })}
            />
            <button
              type="button"
              className={actionClass}
              disabled={
                blocked('type') ||
                !columns.includes(type.column) ||
                !typeOptions.some(option => option.value === type.type)
              }
              onClick={() => onApply(type)}
            >
              유형 변경
            </button>
          </section>
        </div>
      </div>
      <footer className="shrink-0 space-y-3 border-t border-border bg-surface px-5 py-4">
        {error && (
          <p
            role="alert"
            className="max-h-24 overflow-y-auto rounded-lg bg-soft-blue p-3 text-xs leading-5 text-primary"
          >
            {error}
          </p>
        )}
        {editingOperation && (
          <button
            type="button"
            onClick={onCancelOperation}
            disabled={disabled}
            className={`${secondaryButtonClass} w-full disabled:cursor-not-allowed disabled:text-disabled`}
          >
            작업 수정 취소
          </button>
        )}
        <div className="border-b border-border pb-3">
          <button
            type="button"
            onClick={onReset}
            disabled={resetDisabled}
            className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-xs text-muted transition-colors hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
          >
            <RotateCcw size={14} aria-hidden="true" />
            원본 데이터로 초기화
          </button>
        </div>
        {actions}
      </footer>
    </aside>
  );
}
