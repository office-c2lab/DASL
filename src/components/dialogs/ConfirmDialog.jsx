import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { secondaryButtonClass } from '../buttons/buttonStyles';
import ModalPortal from './ModalPortal';

export default function ConfirmDialog({
  title,
  description,
  confirmLabel = '확인',
  size = 'sm',
  destructive = false,
  disabled = false,
  onConfirm,
  onCancel,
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
          onCancel();
        }}
        className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${size === 'lg' ? 'max-w-xl' : 'max-w-sm'} overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40`}
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="확인 창 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div id={descriptionId} className="px-6 py-6 text-sm leading-6 break-keep text-muted">
          {description}
        </div>
        <footer className="flex justify-between gap-2 border-t border-border bg-background px-6 py-4">
          <button ref={cancelRef} type="button" onClick={onCancel} className={secondaryButtonClass}>
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={disabled}
            className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold text-surface focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-border disabled:text-muted ${destructive ? 'bg-error hover:bg-error/90 focus-visible:outline-error' : 'bg-primary hover:bg-deep-blue focus-visible:outline-primary'}`}
          >
            {confirmLabel}
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
