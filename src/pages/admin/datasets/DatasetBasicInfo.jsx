import Tooltip from '../../../components/tooltip/Tooltip';
import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import DatasetFormSection from './components/DatasetFormSection';
import { formatFileSize } from './datasetData';
import { readMockArtifact } from '../../../services/mockBackupDatabase';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';

function InfoRows({ rows }) {
  return (
    <dl className="divide-y divide-border">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="grid gap-2 py-4 text-sm first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 whitespace-pre-wrap break-words leading-6 text-text">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function DatasetBasicInfo({ dataset, current, allowDownload = true, onDownload }) {
  const [downloading, setDownloading] = useState(false);
  const downloadingRef = useRef(false);
  const canDownload = Boolean(onDownload || current?.fileAssetId);
  async function download() {
    if (downloadingRef.current || !canDownload) return;
    downloadingRef.current = true;
    setDownloading(true);
    try {
      const artifact = onDownload
        ? { blob: await onDownload() }
        : await readMockArtifact('files', current.fileAssetId);
      if (!artifact?.blob) throw new Error('원본 파일을 찾을 수 없습니다.');
      const url = URL.createObjectURL(artifact.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = current?.fileName || artifact.name || dataset.name;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, '파일을 다운로드할 수 없습니다.'));
    } finally {
      downloadingRef.current = false;
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-8 border-t border-border pt-7">
      <DatasetFormSection title="기본 정보">
        <InfoRows
          rows={[
            ['데이터셋 이름', dataset.name],
            ['출처', dataset.source || '미등록'],
            ['설명', dataset.description || '등록된 설명이 없습니다.'],
          ]}
        />
      </DatasetFormSection>
      <DatasetFormSection title="파일 정보">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-primary">
            <FileSpreadsheet size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-all text-sm font-medium text-text">
              {current?.fileName || '파일 미등록'}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted">
              <span>{formatFileSize(dataset.fileSize ?? current?.fileSize)}</span>
            </p>
          </div>
          {allowDownload && (
            <Tooltip
              as="button"
              type="button"
              onClick={download}
              disabled={downloading || !canDownload}
              aria-label={
                downloading
                  ? '파일 다운로드 준비 중'
                  : `${current?.fileName || '데이터 파일'} 다운로드`
              }
              content="원본 파일 다운로드"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {downloading ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Download size={18} aria-hidden="true" />
              )}
            </Tooltip>
          )}
        </div>
      </DatasetFormSection>
    </div>
  );
}
