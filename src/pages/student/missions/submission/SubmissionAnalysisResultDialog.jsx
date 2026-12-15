import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import MissionAnalysisResults from '../analysis/MissionAnalysisResults';
import {
  getAnalysisResultName,
  getAnalysisConditionSummary,
} from '../analysis/missionAnalysisResultsList';
import { getAnalysisResultTable } from '../analysis/missionAnalysisResultData';
import { noCodeAnalysisLabel } from '../analysis/missionNoCodeAnalysis';

export default function SubmissionAnalysisResultDialog({ run, onClose }) {
  const ref = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();
  const conditionsId = useId();
  const table = getAnalysisResultTable(run);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        aria-describedby={conditionsId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto h-[80dvh] max-h-[56rem] w-[calc(100%-2rem)] max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40 open:flex"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0 space-y-2">
            <h2 id={titleId} className="text-base font-semibold leading-6 break-words">
              {getAnalysisResultName(run)}
            </h2>
            <p id={conditionsId} className="text-xs leading-5 break-words text-muted">
              {noCodeAnalysisLabel(run.analysisType)} · {getAnalysisConditionSummary(run)}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="분석 결과 닫기"
            onClick={onClose}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-5 pb-4">
          <MissionAnalysisResults run={run} />
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-border px-5 py-3">
          <p className="text-xs text-muted tabular-nums">
            {table.rows.length.toLocaleString('ko-KR')}행 ·{' '}
            {table.columns.length.toLocaleString('ko-KR')}열
          </p>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            닫기
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
