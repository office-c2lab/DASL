import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import DatasetForm from './DatasetForm';

export default function DatasetDialog({ dataset, onSave, onClose }) {
  const dialogRef = useRef(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby="dataset-dialog-title"
        onCancel={event => {
          event.preventDefault();
          if (!isBusy) onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id="dataset-dialog-title" className="text-lg font-semibold">
            데이터셋 수정
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="데이터셋 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <DatasetForm
          dataset={dataset}
          onSave={onSave}
          onClose={onClose}
          onBusyChange={setIsBusy}
          dialog
        />
      </dialog>
    </ModalPortal>
  );
}
