import { useEffect, useId, useRef, useState } from 'react';
import {
  ChartColumn,
  ChartNoAxesColumn,
  ChartLine,
  ListTree,
  ChartScatter,
  ScanSearch,
  X,
  Table2,
} from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { noCodeAnalysisTypes } from './missionNoCodeAnalysis';
import { missionAnalysisGuide } from './missionAnalysisGuide';
import MissionAnalysisGuideExample from './MissionAnalysisGuideExample';

const icons = {
  basic: ChartColumn,
  distribution: ChartNoAxesColumn,
  trend: ChartLine,
  regional: ListTree,
  correlation: ChartScatter,
  outlier: ScanSearch,
  query: Table2,
};
export default function MissionAnalysisTypeGuideDialog({ onClose, initialType = 'basic' }) {
  const dialogRef = useRef(null);
  const confirmRef = useRef(null);
  const contentRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const contentId = useId();
  const [activeType, setActiveType] = useState(
    missionAnalysisGuide[initialType] ? initialType : 'basic'
  );
  const selected = noCodeAnalysisTypes.find(item => item.id === activeType);
  const guide = missionAnalysisGuide[activeType];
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
  function selectType(id) {
    setActiveType(id);
    contentRef.current?.scrollTo({ top: 0 });
  }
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
        className="fixed inset-0 m-auto h-[90dvh] max-h-[52rem] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-pretty break-keep text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-5">
          <div className="space-y-1">
            <h2 id={titleId} className="text-base font-semibold">
              분석 유형 안내
            </h2>
            <p id={descriptionId} className="text-xs leading-5 text-muted">
              분석 목적에 적합한 분석 유형을 확인해 보세요.
            </p>
          </div>
          <button
            type="button"
            aria-label="분석 유형 안내 닫기"
            onClick={onClose}
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav
            aria-label="분석 유형 안내 목록"
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-border bg-background p-2 sm:w-max sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:border-r sm:border-b-0"
          >
            {noCodeAnalysisTypes.map(item => {
              const Icon = icons[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={activeType === item.id}
                  aria-controls={contentId}
                  onClick={() => selectType(item.id)}
                  className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs leading-5 sm:w-full ${activeType === item.id ? 'bg-soft-blue font-medium text-primary' : 'text-muted hover:bg-surface hover:text-primary'}`}
                >
                  <Icon size={14} aria-hidden="true" className="shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div
            ref={contentRef}
            id={contentId}
            role="region"
            aria-label={`${selected.label} 안내 내용`}
            tabIndex={0}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
          >
            <div className="space-y-4">
              <section className="space-y-2">
                <h3 className="text-base font-semibold">{selected.label}</h3>
                <p className="text-sm leading-6">{guide.description}</p>
              </section>
              <section className="space-y-1 rounded-lg bg-background px-3 py-2">
                <h4 className="text-xs text-muted">분석 질문 예시</h4>
                <p className="text-sm leading-6">{guide.question}</p>
              </section>
              <figure className="min-w-0 space-y-2 rounded-xl border border-border p-3">
                <figcaption className="text-xs font-medium">분석 결과 예시</figcaption>
                <MissionAnalysisGuideExample key={activeType} type={activeType} />
                <p className="text-center text-xs leading-5 text-muted">
                  {guide.caption} · 예시 데이터
                </p>
              </figure>
              <section className="space-y-2">
                <h4 className="text-sm font-medium">설정 예시</h4>
                <dl className="divide-y divide-border rounded-lg border border-border px-3">
                  {guide.settings.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-start justify-between gap-4 py-2 text-xs leading-5"
                    >
                      <dt className="shrink-0 text-muted">{label}</dt>
                      <dd className="text-right">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="space-y-2 border-t border-border pt-4">
                <h4 className="text-sm font-medium">이런 경우에 사용하세요</h4>
                <p className="text-sm leading-6">{guide.usage}</p>
              </section>
              <section className="space-y-1 rounded-lg bg-background px-3 py-2 text-muted">
                <h4 className="text-xs font-medium">분석 시 주의사항</h4>
                <p className="text-xs leading-5">{guide.caution}</p>
              </section>
            </div>
          </div>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-4 py-3">
          <button ref={confirmRef} type="button" onClick={onClose} className={primaryButtonClass}>
            확인
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
