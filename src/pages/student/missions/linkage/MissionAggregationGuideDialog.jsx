import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { getLinkageFunctionSql } from './missionLinkageEngine';
import { calculateLinkageGuideExample, linkageFunctionGuides } from './linkageFunctionGuide';

export default function MissionAggregationGuideDialog({ onClose }) {
  const dialogRef = useRef(null);
  const firstRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [selected, setSelected] = useState('sum');
  const guide = linkageFunctionGuides.find(item => item.fn === selected);
  const result = useMemo(() => calculateLinkageGuideExample(guide), [guide]);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    firstRef.current?.focus();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-pretty break-keep text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 px-5 pt-4">
          <h2 id={titleId} className="text-lg font-semibold">
            집계 함수 안내
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="집계 함수 안내 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <p id={descriptionId} className="mb-4 text-sm leading-6 text-muted">
            집계 함수별 계산 방식과 활용 예시를 확인해 보세요.
          </p>
          <div aria-label="집계 함수 선택" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {linkageFunctionGuides.map((item, index) => (
              <button
                ref={index === 0 ? firstRef : undefined}
                key={item.fn}
                type="button"
                aria-label={`${item.label} (${getLinkageFunctionSql(item.fn)}) 안내`}
                aria-pressed={selected === item.fn}
                onClick={() => setSelected(item.fn)}
                className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${selected === item.fn ? 'border-primary bg-soft-blue text-primary' : 'border-border bg-surface text-text hover:bg-background'}`}
              >
                <span>{item.label}</span>
                <span className={`text-xs ${selected === item.fn ? 'text-primary' : 'text-muted'}`}>
                  {getLinkageFunctionSql(item.fn)}
                </span>
              </button>
            ))}
          </div>
          <section
            aria-label={`${guide.label} 계산 예시`}
            className="mt-5 border-t border-border pt-5"
          >
            <h3 className="text-base font-semibold text-text">
              {guide.label} ({getLinkageFunctionSql(guide.fn)})
            </h3>
            <p className="mt-3 text-sm leading-6 text-text">{guide.description}</p>
            <p className="mt-3 text-sm text-muted">계산 예시</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {guide.values.map((value, index) => (
                <div
                  key={index}
                  className={`flex min-h-12 items-center justify-center rounded-lg bg-background px-2 py-2 text-sm ${value === null ? 'text-disabled' : 'text-text'}`}
                >
                  {value === null
                    ? '빈 값'
                    : typeof value === 'number'
                      ? value.toLocaleString()
                      : value}
                </div>
              ))}
            </div>
            <ArrowDown size={16} aria-hidden="true" className="mx-auto my-4 text-disabled" />
            <div className="rounded-xl bg-background px-4 py-5 text-center">
              <p className="text-sm leading-6 text-muted">{guide.expression}</p>
              <p
                aria-live="polite"
                aria-label="예시 집계 결과"
                className="mt-2 text-3xl font-semibold text-primary tabular-nums"
              >
                {result.toLocaleString('ko-KR', { maximumFractionDigits: 4 })}
              </p>
              <p className="mt-2 text-sm text-muted">집계 결과</p>
            </div>
            <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm leading-6">
              <div className="flex gap-4">
                <dt className="w-16 shrink-0 text-text">지원 유형</dt>
                <dd className="text-muted">{guide.types}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-16 shrink-0 text-text">활용 예시</dt>
                <dd className="text-muted">{guide.usage}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm leading-6 text-muted">주의: {guide.note}</p>
          </section>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            확인
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
