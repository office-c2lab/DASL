import { useEffect, useId, useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';

const sampleRows = [
  ['G01', 10],
  ['G02', 20],
  ['G01', null],
  ['G03', 20],
  ['G02', 30],
];
const metrics = [
  ['데이터 유형', '수치형'],
  ['결측값', '1개 (20%)'],
  ['중복값', '1개'],
  ['고유값', '3개'],
  ['평균', '20'],
  ['최솟값 / 최댓값', '10 / 30'],
];

export default function MissionProfilingGuideDialog({ onClose }) {
  const dialogRef = useRef(null);
  const confirmRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    confirmRef.current?.focus();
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
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-pretty break-keep text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            프로파일링 안내
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="프로파일링 안내 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <p id={descriptionId} className="text-sm leading-6 text-muted">
            프로파일링은 데이터의 구조와 특성을 자동으로 분석하여 데이터의 품질과 주요 특징을
            확인하는 과정입니다.
          </p>
          <p className="mt-2 text-xs text-muted">설명용 예시</p>
          <div className="mt-3 grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <section className="min-w-0 rounded-xl border border-border p-3">
              <h3 className="mb-2 text-sm font-semibold">원본 데이터</h3>
              <table className="w-full text-left text-xs">
                <caption className="sr-only">프로파일링 설명용 원본 데이터</caption>
                <thead className="text-muted">
                  <tr>
                    <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                      그룹 코드
                    </th>
                    <th
                      scope="col"
                      className="border-b border-border px-2 py-2 font-medium text-primary"
                    >
                      측정값
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sampleRows.map(([code, value], index) => (
                    <tr key={index}>
                      <td className="px-2 py-2 tabular-nums">{code}</td>
                      <td className="px-2 py-2 tabular-nums">
                        <span
                          className={`block rounded px-2 py-1 ${value === null ? 'bg-background font-medium text-muted' : 'bg-soft-blue text-primary'}`}
                        >
                          {value ?? '빈 값'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className="flex flex-col items-center gap-1 text-xs text-primary">
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="rotate-90 text-muted sm:rotate-0"
              />
              <span>자동 분석</span>
            </div>
            <section className="min-w-0 rounded-xl bg-background p-3">
              <h3 className="mb-3 text-sm font-medium text-primary">프로파일링 결과</h3>
              <dl className="space-y-2 text-sm">
                {metrics.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className="shrink-0 tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted">측정값 컬럼 기준</p>
            </section>
          </div>
          <section className="mt-3 rounded-xl bg-background p-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <h3 className="font-medium">데이터 분포</h3>
              <span className="text-muted">값별 빈도</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-5 sm:gap-10">
              {[10, 20, 30].map(value => (
                <div key={value} className="flex flex-col items-center gap-1 text-xs">
                  <div className="flex h-12 w-full items-end justify-center">
                    <div
                      className={`flex w-full max-w-32 items-center justify-center rounded-md bg-primary text-surface ${value === 20 ? 'h-12' : 'h-6'}`}
                    >
                      {value === 20 ? '2건' : '1건'}
                    </div>
                  </div>
                  <span className="text-muted tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          </section>
          <p className="mt-3 text-sm leading-6 text-muted">
            <span className="block">
              전체 컬럼을 자동으로 분석하며, 원본 데이터는 변경하지 않습니다.
            </span>
            <span className="block">
              결측값과 중복값은 데이터의 특성과 분석 목적에 따라 판단해야 합니다.
            </span>
          </p>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-5 py-4">
          <button ref={confirmRef} type="button" onClick={onClose} className={primaryButtonClass}>
            확인
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
