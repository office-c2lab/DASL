import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import DatasetForm from '../../admin/datasets/DatasetForm';
import { useCreateDataset, useToggleDatasetStatus } from '../../../hooks/useDatasets';
import { toast } from 'sonner';

export default function DatasetRegistrationDialog({ onRegistered, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const { mutateAsync: createDataset } = useCreateDataset();
  const { mutateAsync: toggleStatus } = useToggleDatasetStatus();

  async function addDataset(values) {
    const dataset = await createDataset(values);
    if (dataset.is_active) return dataset;
    try {
      const status = await toggleStatus(dataset.id);
      return { ...dataset, is_active: status.is_active };
    } catch {
      toast.error(
        '데이터셋은 등록되었지만 활성화하지 못했습니다. 데이터셋 관리에서 활성화해 주세요.'
      );
      return dataset;
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    dialog.querySelector('input[name="name"]')?.focus();
    return () => dialog.close();
  }, []);

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          if (!busy) onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold text-text">
            데이터셋 등록
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="데이터셋 등록 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <DatasetForm
          remote
          submitLabel="등록 후 활성화"
          embedded
          onSave={addDataset}
          onClose={onClose}
          onSuccess={onRegistered}
          onBusyChange={setBusy}
        />
      </dialog>
    </ModalPortal>
  );
}
