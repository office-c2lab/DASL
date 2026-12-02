import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { readDatasetFile } from './datasetFile';
import { formatDatasetDate, formatVersion } from './datasetData';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function DatasetVersions({ dataset, onAddVersion, onRestoreVersion }) {
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.namedItem('file').files[0];
    const note = form.elements.namedItem('note').value;
    setBusy(true);
    try {
      const data = await readDatasetFile(file);
      if (!mounted.current) return;
      onAddVersion(data, note);
      form.reset();
      toast.success('새 버전이 등록되었습니다.');
    } catch (error) {
      if (mounted.current) toast.error(error.message || '파일을 읽을 수 없습니다.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-border p-4">
        <label htmlFor="version-file" className="block text-sm font-medium">
          새 버전 파일{' '}
          <span className="text-error" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="version-file"
          name="file"
          type="file"
          accept=".csv,.xlsx,.xls"
          required
          disabled={busy}
          className="block w-full text-sm text-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-soft-blue file:px-3 file:py-2 file:text-primary"
        />
        <p className="text-xs text-muted">
          CSV, XLSX, XLS · 최대 20MB · 엑셀은 첫 번째 시트를 사용합니다.
        </p>
        <label htmlFor="version-note" className="block text-sm font-medium">
          변경 내용
        </label>
        <input
          id="version-note"
          name="note"
          disabled={busy}
          className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:outline-2 focus:outline-primary"
        />
        <button
          type="submit"
          disabled={busy}
          className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? '파일 분석 중' : '새 버전 등록'}
        </button>
      </form>
      {!dataset.versions.length ? (
        <p className="text-center text-sm text-muted">등록된 파일 버전이 없습니다.</p>
      ) : (
        <ul className="divide-y divide-border">
          {[...dataset.versions].reverse().map(version => (
            <li key={version.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {formatVersion(version)}{' '}
                  {dataset.currentVersionId === version.id && (
                    <span className="ml-2 rounded bg-soft-blue px-2 py-1 text-xs text-primary">
                      현재 버전
                    </span>
                  )}
                </p>
                <p className="mt-2 break-words text-sm text-text">{version.fileName}</p>
                <p className="mt-1 text-xs text-muted">
                  {formatDatasetDate(version.createdAt)} · {version.createdBy} · {version.rowCount}
                  행
                </p>
                {version.note && (
                  <p className="mt-1 break-words text-sm text-muted">{version.note}</p>
                )}
              </div>
              {dataset.currentVersionId !== version.id && (
                <button
                  type="button"
                  disabled={busy}
                  className={secondaryButtonClass}
                  onClick={() => {
                    try {
                      onRestoreVersion(version.id);
                      toast.success(
                        `${formatVersion(version)}의 데이터를 새 버전으로 복원했습니다.`
                      );
                    } catch (error) {
                      toast.error(error.message);
                    }
                  }}
                >
                  이 버전으로 복원
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
