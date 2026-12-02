import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import DatasetFileUpload from './components/DatasetFileUpload';

export default function DatasetVersionDialog({ onSave, onClose }) {
  const dialogRef = useRef(null);
  const [fileData, setFileData] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function submit(event) {
    event.preventDefault();
    if (!fileData || busy) {
      toast.error('데이터 파일을 선택하고 검증을 완료해 주세요.');
      return;
    }
    try {
      onSave(fileData, new FormData(event.currentTarget).get('note') || '');
      toast.success('새 버전이 등록되었습니다.');
      onClose();
    } catch (error) {
      toast.error(error.message);
    }
  }
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby="version-dialog-title"
        onCancel={event => {
          event.preventDefault();
          if (!busy) onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <h2 id="version-dialog-title" className="text-lg font-semibold">
            새 버전 등록
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="버전 등록 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form
          id="version-form"
          onSubmit={submit}
          className="min-h-0 space-y-4 overflow-y-auto px-6 py-5"
        >
          <DatasetFileUpload
            value={fileData}
            onChange={setFileData}
            onBusyChange={setBusy}
            label="새 버전 파일"
          />
          <div>
            <label htmlFor="version-note" className="mb-2 block text-sm font-medium">
              변경 내용
            </label>
            <input
              id="version-note"
              name="note"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:outline-2 focus:outline-primary"
            />
          </div>
        </form>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-6 py-4">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryButtonClass}>
            취소
          </button>
          <button
            type="submit"
            form="version-form"
            disabled={busy}
            className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? '파일 검증 중' : '등록'}
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
