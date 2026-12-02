import { LoaderCircle } from 'lucide-react';
import { backupStatuses, restoreStatuses } from './backupData';

export default function BackupStatus({ status, kind = 'backups' }) {
  const statuses = kind === 'restores' ? restoreStatuses : backupStatuses;
  const { label, className } = statuses[status] ?? {
    label: '미등록',
    className: 'text-muted',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${className}`}
    >
      {status === 'running' && (
        <LoaderCircle
          size={15}
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {label}
    </span>
  );
}
