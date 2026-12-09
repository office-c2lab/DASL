import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MissionReportContent from './MissionReportContent';

export default function MissionReportPrint({ submission, onClose, onError }) {
  const frameRef = useRef(null);
  const [target, setTarget] = useState(null);
  useEffect(() => {
    if (!target) return;
    const frame = frameRef.current;
    const printWindow = frame.contentWindow;
    const originalTitle = document.title;
    let cancelled = false;
    const close = () => onClose();
    printWindow.addEventListener('afterprint', close);
    async function print() {
      try {
        await printWindow.document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (cancelled) return;
        // An empty iframe title falls back to the parent page title in browser printing.
        document.title = '\u200B';
        printWindow.focus();
        printWindow.print();
      } catch {
        document.title = originalTitle;
        if (!cancelled) onError();
      }
    }
    void print();
    return () => {
      cancelled = true;
      document.title = originalTitle;
      printWindow.removeEventListener('afterprint', close);
    };
  }, [target, onClose, onError]);
  return (
    <>
      <iframe
        ref={frameRef}
        title="제출 결과물 출력"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none fixed top-0 -left-[10000px] h-[1000px] w-[1000px] border-0"
        srcDoc="<!doctype html><html lang='ko'><head><meta charset='utf-8'></head><body><main id='report-print'></main></body></html>"
        onLoad={async event => {
          const doc = event.currentTarget.contentDocument;
          if (!doc) return;
          doc.title = '\u200B';
          const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map(
            node => {
              const clone = node.cloneNode(true);
              const ready =
                clone.tagName === 'LINK'
                  ? new Promise(resolve => {
                      clone.onload = resolve;
                      clone.onerror = resolve;
                    })
                  : Promise.resolve();
              doc.head.append(clone);
              return ready;
            }
          );
          const printStyle = doc.createElement('style');
          printStyle.textContent =
            '@page { size: A4; margin: 12mm; } body { margin: 0; background: var(--color-surface); color: var(--color-text); } @media print { html, body { width: 1000px; print-color-adjust: exact; -webkit-print-color-adjust: exact; } section, p { break-inside: avoid; } }';
          doc.head.append(printStyle);
          await Promise.all(styles);
          if (frameRef.current?.contentDocument === doc)
            setTarget(doc.getElementById('report-print'));
        }}
      />
      {target &&
        createPortal(
          <MissionReportContent
            savedDashboard={submission.savedDashboard}
            report={submission.report}
            readOnly
          />,
          target
        )}
    </>
  );
}
