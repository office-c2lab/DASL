import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';

export default function SecurityPolicyConfirmDialog({ changes, onClose, onApply }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const id = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 px-6 py-4">
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            데이터 보안 정책 변경
          </h2>
          <button
            type="button"
            aria-label="데이터 보안 정책 변경 창 닫기"
            onClick={onClose}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto px-6 pb-5">
          <p id={`${id}-description`} className="text-sm">
            변경된 보안 정책을 적용하시겠습니까?
          </p>
          <table className="mt-4 w-full table-fixed text-left text-xs sm:text-sm">
            <caption className="sr-only">보안 정책 변경 전후 비교</caption>
            <thead className="text-muted">
              <tr className="border-b border-border">
                {['변경 항목', '변경 전', '변경 후'].map(label => (
                  <th
                    key={label}
                    scope="col"
                    className="px-2 py-3 font-normal first:pl-0 last:pr-0"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {changes.map(change => (
                <tr key={change.key}>
                  <th scope="row" className="py-3 pr-2 text-left font-medium break-words">
                    {change.label}
                  </th>
                  <td className="px-2 py-3 break-words text-muted">{change.before}</td>
                  <td className="py-3 pl-2 font-medium break-words text-primary">{change.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs leading-5 text-muted sm:text-sm">
            변경된 보안 정책은 플랫폼 전체의 데이터 활용 및 분석 결과 반출에 적용됩니다.
          </p>
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-6 py-4">
          <button ref={cancelRef} type="button" onClick={onClose} className={secondaryButtonClass}>
            취소
          </button>
          <button
            type="button"
            onClick={onApply}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue"
          >
            정책 적용
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
