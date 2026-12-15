import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import SubmissionPdfDocument from './SubmissionPdfDocument';
import { submissionArtifactSections } from './submissionArtifacts';

const defaultSections = submissionArtifactSections.map(item => item.id);

export default function MissionReportPrint({
  submission,
  mission,
  sections = defaultSections,
  onClose,
  onError,
}) {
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
        const deadline = performance.now() + 10000;
        while (!cancelled) {
          const documentState = printWindow.document.querySelector('[data-submission-pdf-ready]');
          if (documentState?.dataset.submissionPdfError)
            throw new Error(documentState.dataset.submissionPdfError);
          if (documentState?.dataset.submissionPdfReady === 'true') break;
          if (performance.now() > deadline)
            throw new Error('PDF 문서를 준비하지 못했습니다. 다시 시도해 주세요.');
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
        await Promise.all(
          [...printWindow.document.images].map(image => image.decode().catch(() => {}))
        );
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (cancelled) return;
        const title = `${submission.artifacts?.mission.title ?? mission?.title ?? submission.title ?? '제출 결과물'}_제출결과`;
        document.title = title;
        printWindow.document.title = title;
        printWindow.focus();
        printWindow.print();
      } catch (error) {
        document.title = originalTitle;
        if (!cancelled) onError(error);
      }
    }
    void print();
    return () => {
      cancelled = true;
      document.title = originalTitle;
      printWindow.removeEventListener('afterprint', close);
    };
  }, [target, onClose, onError, submission, mission]);
  return (
    <>
      <iframe
        ref={frameRef}
        title="제출 결과물 출력"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none fixed top-0 -left-[10000px] border-0"
        style={{ width: '210mm', height: '297mm' }}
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
            '@page { size: A4 portrait; margin: 0; } html, body { margin: 0; padding: 0; width: 210mm; background: var(--color-surface); color: var(--color-text); }';
          doc.head.append(printStyle);
          await Promise.all(styles);
          if (frameRef.current?.contentDocument === doc)
            setTarget(doc.getElementById('report-print'));
        }}
      />
      {target &&
        createPortal(
          <SubmissionPdfDocument submission={submission} mission={mission} sections={sections} />,
          target
        )}
    </>
  );
}
