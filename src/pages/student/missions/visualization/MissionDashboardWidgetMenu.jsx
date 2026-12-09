import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal, Settings2, Trash2 } from 'lucide-react';

export default function MissionDashboardWidgetMenu({ title, readOnly, onConfigure, onDelete }) {
  const id = useId(),
    triggerRef = useRef(null),
    menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  function toggle(event) {
    event.stopPropagation();
    const menu = menuRef.current;
    const rect = triggerRef.current.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - 184, rect.right - 176))}px`;
    menu.style.top = `${rect.bottom + 88 > window.innerHeight ? Math.max(8, rect.top - 84) : rect.bottom + 4}px`;
    menu.togglePopover();
    const isOpen = menu.matches(':popover-open');
    setOpen(isOpen);
    if (isOpen) menu.querySelector('[role="menuitem"]')?.focus();
  }
  function action(callback) {
    menuRef.current.hidePopover();
    triggerRef.current.focus();
    callback();
  }
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${title} 위젯 더보기`}
        aria-haspopup="menu"
        aria-controls={id}
        aria-expanded={open}
        onPointerDown={event => event.stopPropagation()}
        onClick={toggle}
        className="dashboard-widget-menu inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <MoreHorizontal size={17} aria-hidden="true" />
      </button>
      {createPortal(
        <div
          ref={menuRef}
          id={id}
          popover="auto"
          role="menu"
          aria-label={`${title} 위젯 관리`}
          onToggle={() => {
            const isOpen = menuRef.current.matches(':popover-open');
            setOpen(isOpen);
          }}
          onClick={event => event.stopPropagation()}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              menuRef.current.hidePopover();
              triggerRef.current.focus();
              return;
            }
            const items = [...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
            const index = items.indexOf(document.activeElement);
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              const next =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? items.length - 1
                    : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
              items[next]?.focus();
            }
          }}
          className="fixed m-0 w-44 rounded-lg border border-border bg-surface p-1 text-sm text-text shadow-lg shadow-navy/10"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => action(onConfigure)}
            className="flex min-h-9 w-full cursor-pointer items-center gap-2 my-1 rounded-md px-3 text-left hover:bg-soft-blue focus:bg-soft-blue focus:outline-none"
          >
            <Settings2 size={15} aria-hidden="true" />
            위젯 설정
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={readOnly}
            onClick={() => action(onDelete)}
            className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left text-error hover:bg-error/10 focus:bg-error/10 focus:outline-none disabled:cursor-not-allowed disabled:text-disabled"
          >
            <Trash2 size={15} aria-hidden="true" />
            위젯 삭제
          </button>
        </div>,
        document.body
      )}
    </>
  );
}
