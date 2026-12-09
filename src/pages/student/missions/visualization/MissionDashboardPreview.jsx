import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useContainerWidth } from 'react-grid-layout';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import MissionDashboardCanvas from './MissionDashboardCanvas';

export default function MissionDashboardPreview({ dashboard, runs, canvasWidth, onClose }) {
  const ref = useRef(null),
    closeRef = useRef(null),
    titleId = useId();
  const contentRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(0);
  const {
    width: viewportWidth,
    containerRef,
    mounted,
  } = useContainerWidth({ measureBeforeMount: true });
  const sourceWidth = canvasWidth > 0 ? canvasWidth : viewportWidth;
  const scale = Math.min(1, viewportWidth / sourceWidth);
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => setContentHeight(content.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [mounted, sourceWidth]);
  useEffect(() => {
    const dialog = ref.current,
      previous = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        style={canvasWidth > 0 ? { maxWidth: Math.min(1024, canvasWidth + 26) } : undefined}
        className="fixed inset-0 m-auto flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-background p-0 text-text shadow-xl backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-5 py-4">
          <h2 id={titleId} className="font-semibold">
            대시보드 미리보기
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="대시보드 미리보기 닫기"
            className="cursor-pointer rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain p-3">
          <div ref={containerRef} className="min-w-0">
            {mounted && (
              <div className="relative overflow-hidden" style={{ height: contentHeight * scale }}>
                <div
                  ref={contentRef}
                  className="absolute top-0 left-0 origin-top-left"
                  style={{ width: sourceWidth, transform: `scale(${scale})` }}
                >
                  <MissionDashboardCanvas dashboard={dashboard} runs={runs} preview />
                </div>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </ModalPortal>
  );
}
