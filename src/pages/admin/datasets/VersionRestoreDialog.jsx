import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { formatVersion } from './datasetData';

export default function VersionRestoreDialog({ dataset, version, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const current = dataset.versions.find(item => item.id === dataset.currentVersionId);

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
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          onCancel();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            버전 복원 확인
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="버전 복원 확인 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div id={descriptionId} className="min-h-0 space-y-4 overflow-y-auto px-6 py-6 text-sm">
          <p className="break-words">
            <strong className="font-semibold">{dataset.name}</strong>의 {formatVersion(version)}{' '}
            데이터를 복원하시겠습니까?
          </p>
          <dl className="space-y-3 rounded-lg bg-background p-4">
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">현재 버전</dt>
              <dd>{current ? formatVersion(current) : '미등록'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">복원 대상</dt>
              <dd className="font-semibold text-primary">{formatVersion(version)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">파일</dt>
              <dd className="min-w-0 break-all text-right">{version.fileName}</dd>
            </div>
          </dl>
          <p className="text-muted">
            선택한 데이터를 새 버전으로 등록합니다. 기존 버전 이력은 유지됩니다.
          </p>
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-6 py-4">
          <button ref={cancelRef} type="button" onClick={onCancel} className={secondaryButtonClass}>
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue"
          >
            복원
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
