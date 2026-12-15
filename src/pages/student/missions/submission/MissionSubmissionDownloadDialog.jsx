import { useEffect, useId, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import { submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactIcon from './SubmissionArtifactIcon';

export default function MissionSubmissionDownloadDialog({ onClose, onDownload }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [selected, setSelected] = useState(submissionArtifactSections.map(item => item.id));
  const allSelected = selected.length === submissionArtifactSections.length;
  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-navy/40"
      >
        <header className="flex items-center justify-between gap-3 px-6 pt-6">
          <h2 id={titleId} className="text-lg font-semibold">
            제출 결과물 다운로드
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="다운로드 창 닫기"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="space-y-5 px-6 py-5">
          <p id={descriptionId} className="text-sm text-muted">
            다운로드할 결과물을 선택해 주세요.
          </p>
          <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-border pb-5 text-sm">
            <span className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={allSelected}
                ref={element => {
                  if (element) element.indeterminate = selected.length > 0 && !allSelected;
                }}
                onChange={event =>
                  setSelected(
                    event.target.checked ? submissionArtifactSections.map(item => item.id) : []
                  )
                }
                className="size-4 accent-primary"
              />
              전체 선택
            </span>
            <span className="text-xs text-muted tabular-nums">
              {selected.length}/{submissionArtifactSections.length}
            </span>
          </label>
          <fieldset className="space-y-5">
            <legend className="sr-only">다운로드할 결과물</legend>
            {submissionArtifactSections.map(item => (
              <label key={item.id} className="flex cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  onChange={event =>
                    setSelected(current =>
                      event.target.checked
                        ? [...current, item.id]
                        : current.filter(id => id !== item.id)
                    )
                  }
                  className="size-4 accent-primary"
                />
                <SubmissionArtifactIcon
                  section={item.id}
                  size={15}
                  className="shrink-0 text-muted"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </fieldset>
          <div className="space-y-2 rounded-xl bg-background p-4 text-xs leading-6">
            <p className="flex items-center justify-between gap-4">
              <span className="text-muted">파일 형식</span>
              <span>PDF 문서 (.pdf)</span>
            </p>
            <p className="text-muted">
              선택한 결과물을 하나의 문서로 출력합니다. 인쇄 창에서 ‘PDF로 저장’을 선택해 주세요.
            </p>
          </div>
          {!selected.length && (
            <p role="status" className="text-xs text-muted">
              결과물을 하나 이상 선택해 주세요.
            </p>
          )}
        </div>
        <footer className="grid grid-cols-2 gap-3 px-6 pb-6">
          <button ref={cancelRef} type="button" onClick={onClose} className={secondaryButtonClass}>
            취소
          </button>
          <button
            type="button"
            disabled={!selected.length}
            onClick={() =>
              onDownload(
                submissionArtifactSections
                  .filter(item => selected.includes(item.id))
                  .map(item => item.id)
              )
            }
            className={`${primaryButtonClass} gap-2`}
          >
            <Download size={15} aria-hidden="true" />
            다운로드
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
