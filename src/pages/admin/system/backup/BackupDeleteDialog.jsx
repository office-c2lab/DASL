import BackupDialog from './BackupDialog';
import { formatBackupDate } from './backupData';
import { formatFileSize } from '../../datasets/datasetData';

export default function BackupDeleteDialog({
  record,
  onCancel,
  onConfirm,
  deleteReason = '',
  busy = false,
}) {
  return (
    <BackupDialog
      title="백업 삭제"
      confirmation
      wide
      destructive
      busy={busy}
      onClose={onCancel}
      onSubmit={onConfirm}
      actionLabel="삭제"
      actionDisabled={Boolean(deleteReason)}
    >
      <p>선택한 백업을 삭제하시겠습니까?</p>
      <dl className="space-y-3 rounded-xl bg-background p-4">
        {[
          ['백업 이름', record.name],
          ['백업 일시', formatBackupDate(record.startedAt ?? record.createdAt)],
          ['용량', record.size == null ? '—' : formatFileSize(record.size)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 break-words text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-error">
        삭제된 백업 파일은 복구할 수 없습니다. 현재 운영 중인 데이터에는 영향을 주지 않습니다.
      </p>
      {deleteReason && <p className="text-error">{deleteReason}</p>}
    </BackupDialog>
  );
}
