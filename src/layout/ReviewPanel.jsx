import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import './ReviewPanel.css';

export default function ReviewPanel({
  id,
  title,
  description,
  ariaLabel,
  closeLabel = `${title} 패널 닫기`,
  onClose,
  children,
  footer,
  placement = 'responsive',
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const trigger = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
    function onKeyDown(event) {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        closeRef.current();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const target = document.getElementById(`${id}-trigger`) ?? trigger;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [id]);
  const panel = (
    <aside
      id={id}
      data-placement={placement}
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-label={ariaLabel}
      tabIndex={-1}
      className={`review-panel fixed inset-y-0 right-0 z-40 flex w-full max-w-sm min-h-0 min-w-0 flex-col overflow-hidden border border-border bg-surface text-text shadow-xl shadow-navy/10 outline-none ${placement === 'viewport' ? '' : 'xl:static xl:z-auto xl:h-full xl:w-auto xl:max-w-none xl:rounded-2xl xl:shadow-none'}`}
    >
      <header
        className={`flex shrink-0 justify-between gap-3 border-b border-border px-5 py-4 ${description ? 'items-start' : 'items-center'}`}
      >
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-semibold text-text">
            {title}
          </h2>
          {description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background ${description ? '-mt-1.5' : ''}`}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 [scrollbar-gutter:stable]">
        {children}
      </div>
      {footer}
    </aside>
  );
  return placement === 'viewport' ? createPortal(panel, document.body) : panel;
}
