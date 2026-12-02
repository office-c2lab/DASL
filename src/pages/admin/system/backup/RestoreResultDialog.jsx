import { useEffect, useId, useRef } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { formatBackupDate, formatBackupDuration } from './backupData';

export default function RestoreResultDialog({ operation, onConfirm }) {
  const dialogRef = useRef(null);
  const id = useId();
  const success = operation.status === 'completed';
  const recovered = operation.rollbackStatus === 'completed';
  const Icon = success ? CheckCircle2 : XCircle;
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onCancel={event => event.preventDefault()}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-text shadow-xl shadow-navy/10 backdrop:bg-navy/40"
      >
        <div className="text-center">
          <Icon
            size={27}
            className={`mx-auto mb-4 ${success ? 'text-success' : 'text-error'}`}
            aria-hidden="true"
          />
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            {success ? '데이터 복구 완료' : '데이터 복구 실패'}
          </h2>
          <p id={`${id}-description`} className="mt-3 text-sm text-muted">
            {success
              ? '선택한 백업 시점으로 시스템 데이터가 정상적으로 복구되었습니다.'
              : '데이터 복구 작업을 완료하지 못했습니다.'}
          </p>
        </div>
        {success ? (
          <dl className="mt-6 space-y-3 rounded-xl bg-background p-4 text-sm">
            {[
              [
                '복구 시점',
                operation.restorePoint ? formatBackupDate(operation.restorePoint) : '—',
              ],
              ['복구 소요 시간', formatBackupDuration(operation.startedAt, operation.finishedAt)],
              [
                '데이터 검증',
                <span key="validation" className="text-success">
                  정상
                </span>,
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="text-right tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="mt-6 divide-y divide-border rounded-xl bg-background px-4 text-sm">
            <div className="py-4">
              <p className="mb-2 text-muted">실패 사유</p>
              <p className="break-words">{operation.error || '실패 사유를 확인할 수 없습니다.'}</p>
            </div>
            <div className="py-4">
              <p className="mb-2 text-muted">시스템 상태</p>
              <p className={recovered ? 'text-success' : 'text-error'}>
                {recovered
                  ? '복구 전 안전 백업으로 정상 복원 완료'
                  : '안전 백업 복원을 확인할 수 없습니다. 유지보수 상태를 유지하며 시스템 점검이 필요합니다.'}
              </p>
            </div>
          </div>
        )}
        <div className={`mt-4 flex ${success ? '' : 'justify-end'}`}>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex h-11 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue ${success ? 'w-full' : ''}`}
          >
            {success ? '다시 로그인' : '확인'}
          </button>
        </div>
      </dialog>
    </ModalPortal>
  );
}
