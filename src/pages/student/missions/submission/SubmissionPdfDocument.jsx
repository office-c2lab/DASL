import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildSubmissionPdfSections, paginatePdfSections } from './submissionPdfModel';
import SubmissionPdfBlocks from './SubmissionPdfBlocks';
import './SubmissionPdfDocument.css';

function PdfPageFrame({
  section,
  pageNumber,
  pageCount,
  continued = false,
  example,
  children,
  probeRef,
}) {
  return (
    <article ref={probeRef} className="pdf-page">
      <header className="pdf-brand">
        <img src="/logo.png" alt="DASL." />
        <p>데이터 보안활용 분석·실습플랫폼</p>
      </header>
      <div className="pdf-section-heading">
        <p className="pdf-kicker">실습 결과 보고서 / {example ? '예시 문서' : '제출 문서'}</p>
        <h1>
          <span>{String(section.number).padStart(2, '0')}</span>
          {section.label}
          {continued && <small>계속</small>}
        </h1>
        <p className="pdf-subtitle">{section.description}</p>
      </div>
      <div className="pdf-page-content">{children}</div>
      <footer className="pdf-page-footer">
        <span>
          DASL. |{' '}
          {example ? '예시 데이터로 구성한 실습 결과 보고서' : '제출 당시 저장된 실습 결과 보고서'}
        </span>
        <span>
          {String(pageNumber).padStart(2, '0')} / {String(pageCount).padStart(2, '0')}
        </span>
      </footer>
    </article>
  );
}

export default function SubmissionPdfDocument({ submission, mission, sections }) {
  const model = useMemo(
    () => buildSubmissionPdfSections(submission, sections),
    [submission, sections]
  );
  const measureRef = useRef(null);
  const probeRef = useRef(null);
  const [layout, setLayout] = useState(null);
  const example = submission.id?.startsWith('mock-work:');
  useLayoutEffect(() => {
    let cancelled = false;
    async function paginate() {
      try {
        await measureRef.current.ownerDocument.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (cancelled) return;
        const capacity = probeRef.current.querySelector('.pdf-page-content').clientHeight - 8;
        const measurements = [...measureRef.current.querySelectorAll('[data-pdf-section]')];
        const measured = model.map((section, index) => ({
          ...section,
          blocks: section.blocks.map((block, blockIndex) => {
            const element = measurements[index].children[blockIndex];
            return {
              ...block,
              height:
                element.getBoundingClientRect().height +
                parseFloat(getComputedStyle(element).marginBottom || 0),
            };
          }),
        }));
        setLayout({ pages: paginatePdfSections(measured, capacity) });
      } catch (error) {
        if (!cancelled) setLayout({ error: error.message });
      }
    }
    if (model.length) void paginate();
    return () => {
      cancelled = true;
    };
  }, [model]);
  return (
    <div
      className="submission-pdf"
      data-submission-pdf-ready={layout?.pages?.length ? 'true' : 'false'}
      data-submission-pdf-error={layout?.error || undefined}
    >
      <div className="pdf-measure" ref={measureRef} aria-hidden="true">
        {model.map(section => (
          <div key={section.id} data-pdf-section={section.id}>
            {section.blocks.map(block => (
              <div key={block.key} className="pdf-block">
                <SubmissionPdfBlocks block={block} submission={submission} mission={mission} />
              </div>
            ))}
          </div>
        ))}
      </div>
      {model.length > 0 && (
        <div className="pdf-probe" aria-hidden="true">
          <PdfPageFrame
            section={model[0]}
            pageNumber={1}
            pageCount={1}
            example={example}
            probeRef={probeRef}
          />
        </div>
      )}
      {layout?.pages?.map((page, index) => (
        <PdfPageFrame
          key={`${page.section.id}:${index}`}
          section={page.section}
          pageNumber={index + 1}
          pageCount={layout.pages.length}
          continued={page.continued}
          example={example}
        >
          {page.blocks.map(block => (
            <div key={block.key} className="pdf-block">
              <SubmissionPdfBlocks block={block} submission={submission} mission={mission} />
            </div>
          ))}
        </PdfPageFrame>
      ))}
    </div>
  );
}
