import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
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
  const ref = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const [draft, setDraft] = useState(() => structuredClone(widget));
  const result = runs.find(run => run.id === draft.runId);
  const table = getAnalysisResultTable(result);
  const numeric = getAnalysisNumericColumns(table);
  const error = getDashboardError({ ...dashboard, widgets: [draft] }, runs);
  const chart = !['table', 'stat'].includes(draft.type);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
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
        ref={ref}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-navy/40"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            시각화 설정
          </h2>
          <button
            type="button"
            aria-label="시각화 설정 닫기"
            onClick={onClose}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <form
          onSubmit={event => {
            event.preventDefault();
            if (!error) onApply(draft);
          }}
        >
          <div className="space-y-5 p-5">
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
              <div className="grid gap-4 sm:grid-cols-2">
                {select(
                  '가로축',
                  draft.xColumn,
                  [
                    { value: 'row', label: '행 순서', disabled: draft.type === 'scatter' },
                    ...table.columns.map((label, index) => ({
                      value: String(index),
                      label,
                      disabled:
                        draft.type === 'scatter' &&
                        !numeric.some(column => column.value === String(index)),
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
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-5">
            {error && (
              <p role="status" className="mr-auto w-full text-xs leading-5 text-muted">
                {error}
              </p>
            )}
            <button
              ref={cancelRef}
              type="button"
              onClick={onClose}
              className={secondaryButtonClass}
            >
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
