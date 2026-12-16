import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { panelTitleClass } from '../../../../layout/panelStyles';
import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import {
  getAnalysisNumericColumns,
  getAnalysisResultTable,
} from '../analysis/missionAnalysisResultData';
import { getDashboardError } from './missionDashboard';
import {
  createFixedResultWidget,
  getFixedChartTypeOptions,
  updateFixedWidget,
} from './fixedDashboard';

export default function FixedDashboardSettingsDialog({
  dashboard,
  widget,
  runs,
  onApply,
  onClose,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  const [draft, setDraft] = useState(() => structuredClone(widget));
  const result = runs.find(run => run.id === draft.runId);
  const table = getAnalysisResultTable(result);
  const numeric = getAnalysisNumericColumns(table);
  const error = getDashboardError({ ...dashboard, widgets: [draft] }, runs);
  const chart = !['table', 'stat'].includes(draft.type);
  const select = (label, value, options, field) => (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted">{label}</p>
      <CustomDropdown
        ariaLabel={label}
        value={value}
        options={options}
        onChange={next =>
          setDraft(current => updateFixedWidget(current, { [field]: next }, result))
        }
      />
    </div>
  );
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40 open:flex"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className={panelTitleClass}>
            시각화 설정
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="시각화 설정 창 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={event => {
            event.preventDefault();
            if (!error) onApply(draft);
          }}
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 [scrollbar-gutter:stable]">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${titleId}-input`} className="text-xs font-medium text-muted">
                  시각화 제목
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft(current => updateFixedWidget(current, { titleMode: 'auto' }, result))
                  }
                  className="cursor-pointer text-xs text-primary hover:text-deep-blue focus-visible:outline-2 focus-visible:outline-primary"
                >
                  자동 제목 적용
                </button>
              </div>
              <input
                id={`${titleId}-input`}
                value={draft.title}
                onChange={event =>
                  setDraft(current => ({
                    ...current,
                    title: event.target.value,
                    titleMode: 'custom',
                  }))
                }
                maxLength={100}
                className="h-11 w-full rounded-lg border border-border px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">표현 방식</p>
              <CustomDropdown
                ariaLabel="표현 방식"
                value={draft.type}
                options={getFixedChartTypeOptions(result)}
                onChange={type => {
                  if (result) {
                    const defaults = createFixedResultWidget(result, type);
                    setDraft(current =>
                      updateFixedWidget(
                        current,
                        {
                          type,
                          xColumn: defaults.xColumn,
                          yColumn: defaults.yColumn,
                          statistic: defaults.statistic,
                        },
                        result
                      )
                    );
                  }
                }}
              />
            </div>
            {chart && (
              <div className="grid gap-4">
                {select(
                  '가로축',
                  draft.xColumn,
                  [
                    { value: 'row', label: '행 순서' },
                    ...table.columns.map((label, index) => ({
                      value: String(index),
                      label,
                    })),
                  ],
                  'xColumn'
                )}
                {select('분석 값', draft.yColumn, numeric, 'yColumn')}
              </div>
            )}
            {draft.type === 'stat' && (
              <>
                {select(
                  '계산 방법',
                  draft.statistic,
                  [
                    { value: 'sum', label: '합계' },
                    { value: 'avg', label: '평균' },
                    { value: 'min', label: '최솟값' },
                    { value: 'max', label: '최댓값' },
                    { value: 'rows', label: '결과 행 수' },
                  ],
                  'statistic'
                )}
                {draft.statistic !== 'rows' && select('분석 값', draft.yColumn, numeric, 'yColumn')}
              </>
            )}
            <p className="text-xs leading-6 text-muted">
              카드 크기와 색상은 공통 디자인으로 적용됩니다.
            </p>
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4">
            {error && (
              <p role="status" className="mr-auto w-full text-xs leading-5 text-muted">
                {error}
              </p>
            )}
            <button type="button" onClick={onClose} className={secondaryButtonClass}>
              취소
            </button>
            <button type="submit" disabled={Boolean(error)} className={primaryButtonClass}>
              적용
            </button>
          </footer>
        </form>
      </dialog>
    </ModalPortal>
  );
}
