import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { secondaryButtonClass } from '../buttons/buttonStyles';
import ModalPortal from './ModalPortal';

export default function DeleteConfirmDialog({
  name,
  entityLabel = '사용자',
  onConfirm,
  onCancel,
  pending = false,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => dialog.close();
  }, []);

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          if (!pending) onCancel();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40"
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {entityLabel} 삭제
          </h2>
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            aria-label="삭제 확인 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div id={descriptionId} className="px-6 py-6 text-sm">
          <p className="break-words">
            <strong className="font-semibold">{name}</strong> 항목을 삭제하시겠습니까?
          </p>
          <p className="mt-2 text-muted">삭제한 항목은 복구할 수 없습니다.</p>
        </div>
        <footer className="flex justify-end gap-2 border-t border-border bg-background px-6 py-4">
          <button
            ref={cancelRef}
            type="button"
            disabled={pending}
            onClick={onCancel}
            className={secondaryButtonClass}
          >
            취소
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-error px-4 text-sm font-semibold text-surface hover:bg-error/90"
          >
            {pending ? '삭제 중' : '삭제'}
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
