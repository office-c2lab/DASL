import { useEffect, useId, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';

export default function MissionExportRestrictedDialog({ reason, onClose }) {
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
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
  return (
    <ModalPortal>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-border bg-surface p-5 text-text shadow-xl backdrop:bg-navy/40"
      >
        <span className="mb-4 inline-flex size-11 items-center justify-center rounded-full bg-error/5 text-error">
          <ShieldAlert size={22} aria-hidden="true" />
        </span>
        <h2 id={titleId} className="text-lg font-semibold">
          파일 출력 제한
        </h2>
        <div id={descriptionId} className="space-y-4 py-4">
          <p className="text-sm leading-6">
            데이터 반출 정책에 따라 해당 실습 결과물을 출력할 수 없습니다.
          </p>
          <div className="rounded-lg bg-background p-3 text-sm leading-6">
            <p className="mb-1 text-muted">제한 사유</p>
            <p>{reason}</p>
          </div>
        </div>
        <button
          ref={buttonRef}
          type="button"
          onClick={onClose}
          className={`${primaryButtonClass} w-full`}
        >
          확인
        </button>
      </dialog>
    </ModalPortal>
  );
}
