import { useEffect, useId, useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';

const methods = [
  ['컬럼 역할 설정', '분석에 사용할 컬럼의 역할을 지정', '그룹 코드', '집계 기준'],
  ['결측값 처리', '비어 있는 값을 대체하거나 제거', '빈 값', '평균값'],
  ['이상값 처리', '비정상적으로 크거나 작은 값을 확인하고 처리', '9999', '제외'],
  ['중복 데이터 처리', '동일한 데이터가 반복된 경우 정리', 'A, A, B', 'A, B'],
  ['데이터 유형 변경', '분석에 적합한 데이터 형식으로 변환', '"100"', '100'],
  ['데이터 필터링', '조건에 해당하는 데이터만 추출', '10, 20, 30', '20, 30'],
];

function ComparisonTable({ after = false }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
        <h4>{after ? '처리 후' : '처리 전'}</h4>
        {after && <span className="text-primary">평균값 대체</span>}
      </div>
      <div className="rounded-lg border border-border bg-surface p-3">
        <table className="w-full text-left text-xs leading-5">
          <caption className="sr-only">
            {after ? '평균값 대체 처리 후' : '결측값 처리 전'} 예시
          </caption>
          <thead className="text-muted">
            <tr>
              {['그룹 코드', '측정값'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-1 py-2 font-medium"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {[
              ['G01', 10],
              ['G02', after ? 20 : '빈 값'],
              ['G03', 30],
            ].map(([code, value], index) => (
              <tr key={code}>
                <td className="px-1 py-2">{code}</td>
                <td className="px-1 py-2 tabular-nums">
                  <span
                    className={
                      index === 1
                        ? `block rounded px-2 py-0.5 ${after ? 'bg-soft-blue text-primary' : 'bg-background text-muted'}`
                        : 'block px-2 py-0.5'
                    }
                  >
                    {value}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function MissionPreprocessingGuideDialog({ onClose }) {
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
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[44rem] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-pretty break-keep text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            전처리 방법 안내
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="전처리 방법 안내 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5">
          <p id={descriptionId} className="text-sm leading-6 text-muted">
            데이터 전처리는 데이터의 품질을 개선하고 분석 목적에 적합한 형태로 정리하는 과정입니다.
          </p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs leading-5">
              <caption className="sr-only">전처리 방법별 설명과 처리 예시</caption>
              <thead className="bg-background text-muted">
                <tr>
                  {['전처리 방법', '설명', '처리 예시'].map(label => (
                    <th
                      key={label}
                      scope="col"
                      className="border-b border-border px-3 py-2 font-medium whitespace-nowrap"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {methods.map(([label, description, before, after]) => (
                  <tr key={label}>
                    <th scope="row" className="px-3 py-4 font-medium whitespace-nowrap">
                      {label}
                    </th>
                    <td className="min-w-36 px-3 py-4 text-muted">{description}</td>
                    <td className="px-3 py-4">
                      <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                        <span className="rounded bg-background px-1.5 py-0.5 text-muted">
                          {before}
                        </span>
                        <ArrowRight size={12} aria-hidden="true" className="shrink-0 text-muted" />
                        <span className="sr-only">처리 후</span>
                        <span className="rounded bg-soft-blue px-1.5 py-0.5 text-primary">
                          {after}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section className="mt-3 rounded-xl bg-background p-3">
            <h3 className="mb-3 text-sm font-medium text-primary">전처리 전후 비교</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <ComparisonTable />
              <ComparisonTable after />
            </div>
          </section>
          <p className="mt-3 text-xs leading-5 text-muted">
            <span className="block">
              전처리 방법에 따라 분석 결과가 달라질 수 있으므로 데이터의 특성과 분석 목적을 고려해야
              합니다.
            </span>
            <span className="block">
              원본 데이터는 유지되며 전처리 결과에만 변경 사항이 적용됩니다.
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
