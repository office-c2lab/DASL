import { useEffect, useId, useRef } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';

export default function StudentFeedbackDialog({ mission, onClose }) {
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    buttonRef.current?.focus();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  const reviewedAt = mission.feedback?.reviewedAt;
  return (
    <ModalPortal>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl open:flex backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            교수자 피드백
          </h2>
          <button
            type="button"
            aria-label="교수자 피드백 닫기"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-5">
          <h3 className="text-base font-semibold">{mission.title}</h3>
          <p className="mt-2 text-sm text-muted">
            {mission.professor}
            {reviewedAt && (
              <>
                {' '}
                ·{' '}
                <time dateTime={reviewedAt}>
                  {new Intl.DateTimeFormat('sv-SE', {
                    timeZone: 'Asia/Seoul',
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                    .format(new Date(reviewedAt))
                    .replaceAll('-', '.')}
                </time>
              </>
            )}
          </p>
          <section aria-label="검토 의견" className="mt-5 rounded-xl bg-background p-4">
            <h4 className="mb-3 text-sm font-semibold">검토 의견</h4>
            <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
              {mission.feedback?.content || '등록된 검토 의견이 없습니다.'}
            </p>
          </section>
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-5 py-4">
          <Link
            to={getStudentMissionDestination(mission.id, 'result').to}
            className="inline-flex items-center gap-1 text-sm text-primary hover:text-deep-blue"
          >
            실습 결과 확인
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button ref={buttonRef} type="button" onClick={onClose} className={primaryButtonClass}>
            확인
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
