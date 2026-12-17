import { useEffect, useId, useRef } from 'react';
import { Info, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';

const categories = [
  ['식별자', '개인을 직접 식별할 수 있는 정보', '이름, 개인 식별번호'],
  ['준식별자', '다른 정보와 결합하여 개인을 식별할 수 있는 정보', '나이, 거주 지역'],
  ['민감정보', '개인의 사생활과 관련된 민감한 정보', '건강정보, 종교'],
  ['일반정보', '위 분류에 해당하지 않는 정보', '제품 유형, 일반 측정값'],
];
const decisions = [
  ['민감도 분류', '원본 데이터의 특성과 노출 위험에 따라 보호 수준을 결정합니다.'],
  ['활용 가능 범위', '원본 데이터의 분석·공유·공개·반출이 가능한 범위를 선택합니다.'],
];

export default function MissionGovernanceGuideDialog({ onClose }) {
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
            보안 판단 기준 안내
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="보안 판단 기준 안내 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-6">
          <p id={descriptionId} className="text-sm leading-6 text-muted">
            원본 데이터의 민감도와 활용 범위를 판단합니다. 분석 결과의 공유 및 반출 가능 여부는 최종
            분석 보고서에서 판단합니다.
          </p>
          <section className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">데이터 특성 분류</h3>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs leading-5">
                <caption className="sr-only">데이터 특성별 판단 기준과 예시</caption>
                <thead className="bg-background text-muted">
                  <tr>
                    {['분류', '판단 기준', '예시'].map(label => (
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
                  {categories.map(([label, criterion, example]) => (
                    <tr key={label}>
                      <th scope="row" className="px-3 py-5 font-medium whitespace-nowrap">
                        <span
                          className={`inline-block rounded px-2 py-1 ${label === '식별자' ? 'bg-light-blue/20 text-deep-blue' : label === '민감정보' ? 'bg-sensitive-background text-sensitive' : label === '일반정보' ? 'bg-background text-muted' : 'bg-soft-blue text-primary'}`}
                        >
                          {label}
                        </span>
                      </th>
                      <td className="min-w-40 px-3 py-5">{criterion}</td>
                      <td className="min-w-28 px-3 py-5 text-muted">{example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">데이터 보호 및 활용 기준</h3>
            <dl className="space-y-1 rounded-xl bg-background p-3 text-xs leading-6">
              {decisions.map(([label, description]) => (
                <div
                  key={label}
                  className="grid gap-1 sm:grid-cols-[5.75rem_minmax(0,1fr)] sm:gap-3"
                >
                  <dt className="font-medium text-primary">{label}</dt>
                  <dd className="text-muted">{description}</dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="mt-3 flex items-start gap-2 text-xs leading-6 text-muted">
            <Info size={13} aria-hidden="true" className="mt-1.5 shrink-0" />
            <span>실습에서의 판단은 실제 시스템의 접근 및 반출 권한을 변경하지 않습니다.</span>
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
