import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';
import MissionDashboardSettings, { dashboardInputClass } from './MissionDashboardSettings';
import { getDashboardError } from './missionDashboard';

export default function MissionDashboardSettingsDialog({
  dashboard,
  runs,
  widgetId,
  readOnly,
  onApply,
  onDelete,
  onClose,
}) {
  const dialogRef = useRef(null),
    closeRef = useRef(null),
    titleId = useId();
  const [draft, setDraft] = useState(() => structuredClone(dashboard));
  const widget = draft.widgets.find(item => item.id === widgetId);
  const error = widget
    ? getDashboardError({ ...draft, widgets: [widget] }, runs)
    : typeof draft.title !== 'string' || !draft.title.trim()
      ? '대시보드 제목을 입력해 주세요.'
      : '';
  useEffect(() => {
    const dialog = dialogRef.current,
      previous = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  function changeWidget(patch) {
    setDraft(current => ({
      ...current,
      widgets: current.widgets.map(item => (item.id === widgetId ? { ...item, ...patch } : item)),
    }));
  }
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            {widget ? '위젯 설정' : '대시보드 설정'}
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="설정 창 닫기"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
          {widget ? (
            <MissionDashboardSettings
              widget={widget}
              runs={runs}
              disabled={readOnly}
              onChange={changeWidget}
              onDelete={() => {
                if (!readOnly) {
                  onDelete(widget.id);
                  onClose();
                }
              }}
            />
          ) : (
            <div className="space-y-5">
              <label className="block space-y-2">
                <span className="text-sm text-muted">대시보드 제목</span>
                <input
                  className={dashboardInputClass}
                  value={draft.title}
                  disabled={readOnly}
                  maxLength={150}
                  onChange={event => setDraft({ ...draft, title: event.target.value })}
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-muted">설명</span>
                <textarea
                  aria-label="설명"
                  className={dashboardInputClass}
                  rows={4}
                  value={draft.subtitle}
                  disabled={readOnly}
                  maxLength={500}
                  onChange={event => setDraft({ ...draft, subtitle: event.target.value })}
                />
              </label>
            </div>
          )}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-4">
          {error && (
            <p role="status" className="mr-auto text-xs text-muted">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            {readOnly ? '닫기' : '취소'}
          </button>
          {!readOnly && (
            <button
              type="button"
              disabled={Boolean(error)}
              className={primaryButtonClass}
              onClick={() => {
                if (error) return;
                onApply(draft);
                onClose();
              }}
            >
              적용
            </button>
          )}
        </footer>
      </dialog>
    </ModalPortal>
  );
}
