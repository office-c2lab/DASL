import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';

export default function BackupDialog({
  title,
  children,
  onClose,
  onSubmit,
  actionLabel,
  busy = false,
  confirmation = false,
  wide = false,
  closeLabel,
  footerStart,
  actionDisabled = false,
  destructive = false,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    if (confirmation) cancelRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, [confirmation]);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        role={confirmation ? 'alertdialog' : undefined}
        aria-labelledby={`${id}-title`}
        aria-describedby={confirmation ? `${id}-content` : undefined}
        onCancel={event => {
          event.preventDefault();
          if (!busy) onClose();
        }}
        className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40`}
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={`${title} 창 닫기`}
            disabled={busy}
            onClick={onClose}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div id={`${id}-content`} className="min-h-0 overflow-y-auto px-6 py-5">
          <form
            id={`${id}-form`}
            onSubmit={event => {
              event.preventDefault();
              if (!busy && !actionDisabled) onSubmit?.(event);
            }}
          >
            <fieldset disabled={busy} className="space-y-4 text-sm">
              {children}
            </fieldset>
          </form>
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-6 py-4">
          {footerStart && <div className="mr-auto">{footerStart}</div>}
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onClose}
            className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {closeLabel ?? (actionLabel ? '취소' : '닫기')}
          </button>
          {actionLabel && (
            <button
              type="submit"
              form={`${id}-form`}
              disabled={busy || actionDisabled}
              className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold text-surface disabled:cursor-not-allowed disabled:opacity-60 ${destructive ? 'bg-error hover:bg-error/90' : 'bg-primary hover:bg-deep-blue'}`}
            >
              {busy ? '처리 중' : actionLabel}
            </button>
          )}
        </footer>
      </dialog>
    </ModalPortal>
  );
}
