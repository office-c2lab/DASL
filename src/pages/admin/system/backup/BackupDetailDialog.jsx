import Tooltip from '../../../../components/tooltip/Tooltip';
import BackupDialog from './BackupDialog';
import BackupStatus from './BackupStatus';
import { backupTargets, formatBackupDate, formatBackupDuration } from './backupData';
import { formatFileSize } from '../../datasets/datasetData';

export default function BackupDetailDialog({
  record,
  kind,
  onClose,
  onRestore,
  onRetry,
  onDelete,
  operationRunning,
  deleteReason = '',
}) {
  const isBackup = kind === 'backups';
  const terminal = ['completed', 'failed'].includes(record.status);
  const targets = record.targets ?? backupTargets;
  const allTargets =
    backupTargets.every(target => targets.includes(target)) &&
    targets.length === backupTargets.length;
  const progress = Number.isFinite(record.progress)
    ? Math.max(0, Math.min(100, record.progress))
    : null;
  const date = value => (value ? formatBackupDate(value, true) : '—');
  const action =
    isBackup && terminal ? (record.status === 'completed' ? '복구' : '다시 백업') : undefined;
  return (
    <BackupDialog
      title={isBackup ? '백업 상세 정보' : '복구 상세 정보'}
      wide
      onClose={onClose}
      closeLabel="닫기"
      actionLabel={action}
      actionDisabled={
        operationRunning || (record.status === 'completed' && record.restorable === false)
      }
      onSubmit={action ? (record.status === 'completed' ? onRestore : onRetry) : undefined}
      footerStart={
        isBackup && terminal ? (
          <Tooltip
            as="button"
            type="button"
            onClick={onDelete}
            disabled={Boolean(deleteReason)}
            content={deleteReason || undefined}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-error px-4 text-sm font-semibold text-surface hover:bg-error/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            삭제
          </Tooltip>
        ) : undefined
      }
    >
      <dl className="divide-y divide-border">
        {[
          ['백업 이름', record.name],
          ['백업 유형', record.type === 'auto' ? '자동' : '수동'],
          ['상태', <BackupStatus key="status" status={record.status} kind={kind} />],
          [
            '용량',
            record.status === 'completed' && record.size != null
              ? formatFileSize(record.size)
              : '—',
          ],
          ['시작 일시', date(record.startedAt)],
          ['종료 일시', date(record.finishedAt)],
          ['소요 시간', formatBackupDuration(record.startedAt, record.finishedAt)],
          ['실행자', record.actor],
          [
            isBackup ? '백업 대상' : '복구 대상',
            allTargets ? '전체 시스템 데이터' : targets.join(', ') || '—',
          ],
          ['메모', record.memo || '—'],
        ].map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 py-3.5 first:pt-0 last:pb-0"
          >
            <dt className="text-muted">{label}</dt>
            <dd className="whitespace-pre-wrap break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {record.contents && (
        <section aria-label="백업 데이터" className="rounded-xl bg-background p-4">
          <h3 className="mb-3 font-medium">백업 데이터</h3>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              ['사용자', record.contents.users],
              ['데이터셋', record.contents.datasets],
              ['원본 파일', record.contents.files],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 font-semibold">
                  {value.toLocaleString('ko-KR')}
                  {label === '사용자' ? '명' : '개'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {isBackup && record.status === 'completed' && record.restorable === false && (
        <p className="text-error">
          {record.error || '복구할 백업 파일이 없습니다. 새 백업을 생성해 주세요.'}
        </p>
      )}
      {isBackup && terminal && deleteReason && (
        <p className="text-sm text-warning">{deleteReason}</p>
      )}
      {record.status === 'failed' && (
        <div className="space-y-2 rounded-lg bg-background p-4">
          <p className="font-medium text-error">실패 사유</p>
          <p className="break-words">{record.error || '실패 사유를 확인할 수 없습니다.'}</p>
        </div>
      )}
      {record.status === 'running' && (
        <div className="space-y-2">
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-muted">{isBackup ? '백업' : '복구'} 진행도</span>
            <span className="font-medium text-primary">
              {progress === null ? '확인 중' : `${progress}%`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={isBackup ? '백업 진행도' : '복구 진행도'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress ?? undefined}
            className="h-1 overflow-hidden rounded-full bg-border"
          >
            <div
              className={`h-full rounded-full bg-primary ${progress === null ? 'w-1/2 animate-pulse motion-reduce:animate-none' : ''}`}
              style={progress === null ? undefined : { width: `${progress}%` }}
            />
          </div>
        </div>
      )}
      {record.status === 'queued' && (
        <p className="text-muted">{isBackup ? '백업' : '복구'} 작업이 실행을 기다리고 있습니다.</p>
      )}
    </BackupDialog>
  );
}
