import { useState } from 'react';
import { toast } from 'sonner';
import { formatDatasetDate, formatVersion } from './datasetData';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import DatasetVersionDialog from './DatasetVersionDialog';
import VersionRestoreDialog from './VersionRestoreDialog';

export default function DatasetVersions({
  dataset,
  onAddVersion,
  onRestoreVersion,
  readOnly = false,
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-text">버전 이력</h2>
        {!readOnly && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className={secondaryButtonClass}
          >
            새 버전 등록
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-160 text-left text-sm">
          <caption className="sr-only">데이터셋 버전 이력</caption>
          <thead className="text-xs text-muted">
            <tr>
              {['버전', '등록일', '등록자', '변경 내용', '관리'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-3 py-3 font-medium first:pl-0"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {[...dataset.versions].reverse().map(version => (
              <tr key={version.id}>
                <td className="py-3 pr-3 whitespace-nowrap">{formatVersion(version)}</td>
                <td className="px-3 py-3 whitespace-nowrap">
                  {formatDatasetDate(version.createdAt)}
                </td>
                <td className="px-3 py-3">{version.createdBy}</td>
                <td className="px-3 py-3">
                  {version.note || '—'}
                  <p className="mt-1 break-all text-xs text-muted">{version.fileName}</p>
                </td>
                <td className="px-3 py-3">
                  {version.id === dataset.currentVersionId ? (
                    <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-transparent bg-soft-blue px-4 text-sm font-semibold text-primary">
                      현재
                    </span>
                  ) : readOnly ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <button
                      type="button"
                      className={secondaryButtonClass}
                      onClick={() => setRestoreTarget(version)}
                    >
                      복원
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!dataset.versions.length && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-muted">
                  등록된 파일 버전이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {uploadOpen && !readOnly && (
        <DatasetVersionDialog onSave={onAddVersion} onClose={() => setUploadOpen(false)} />
      )}
      {restoreTarget && !readOnly && (
        <VersionRestoreDialog
          dataset={dataset}
          version={restoreTarget}
          onCancel={() => setRestoreTarget(null)}
          onConfirm={() => {
            try {
              onRestoreVersion(restoreTarget.id);
              toast.success(`${formatVersion(restoreTarget)}의 데이터를 새 버전으로 복원했습니다.`);
              setRestoreTarget(null);
            } catch (error) {
              toast.error(error.message || '버전을 복원할 수 없습니다.');
            }
          }}
        />
      )}
    </div>
  );
}
