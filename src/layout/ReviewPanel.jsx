import { panelTitleClass } from './panelStyles';
import { MissionToolsContext } from '../components/assistant/missionToolsContext';
import { useContext, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import PanelCloseButton from '../components/panels/PanelCloseButton';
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
  embedded = false,
  tool = 'stage',
}) {
  const tools = useContext(MissionToolsContext);
  const setActive = tools?.setActive;
  useEffect(() => {
    if (!setActive || embedded) return;
    setActive(tool);
    return () => setActive(current => (current === tool ? null : current));
  }, [setActive, embedded, tool]);
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (embedded) return;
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
  }, [id, embedded]);
  const panel = (
    <aside
      id={id}
      data-placement={placement}
      ref={panelRef}
      role={tools || embedded ? 'region' : 'dialog'}
      aria-modal={tools || embedded ? undefined : 'false'}
      aria-labelledby={embedded ? undefined : titleId}
      aria-label={ariaLabel ?? (embedded ? title : undefined)}
      tabIndex={-1}
      className={
        tools || embedded
          ? 'review-panel flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-surface text-text outline-none'
          : `review-panel fixed inset-y-0 right-0 z-40 flex w-full max-w-sm min-h-0 min-w-0 flex-col overflow-hidden border border-border bg-surface text-text shadow-xl shadow-navy/10 outline-none ${placement === 'viewport' ? '' : 'xl:static xl:z-auto xl:h-full xl:w-auto xl:max-w-none xl:rounded-2xl xl:shadow-none'}`
      }
    >
      {!embedded && (
        <header
          className={`flex shrink-0 justify-between gap-3 border-b border-border px-5 py-4 ${description ? 'items-start' : 'items-center'}`}
        >
          <div className="min-w-0">
            <h2 id={titleId} className={panelTitleClass}>
              {title}
            </h2>
            {description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}
          </div>
          <PanelCloseButton
            onClose={onClose}
            ariaLabel={closeLabel}
            className={description ? '-mt-1.5' : ''}
          />
        </header>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 [scrollbar-gutter:stable]">
        {children}
      </div>
      {footer}
    </aside>
  );
  if (embedded) return panel;
  const slot = tool === 'report' ? tools?.reportSlot : tools?.slot;
  if (tools) return slot ? createPortal(panel, slot) : null;
  return placement === 'viewport' ? createPortal(panel, document.body) : panel;
}
