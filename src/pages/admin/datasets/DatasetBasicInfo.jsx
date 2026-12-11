import { useState } from 'react';
import {
  CircleCheck,
  CircleMinus,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import DatasetFormSection from './components/DatasetFormSection';
import { formatDatasetDate, formatFileSize } from './datasetData';
import { datasetPurposes, getDatasetPurpose } from './datasetPurpose';
import { datasetSecurityLabel, normalizeDatasetSecurity } from './datasetSecurity';
import { readMockArtifact } from '../../../services/mockBackupDatabase';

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

function SecurityValue({ value }) {
  const Icon = value === 'restricted' ? LockKeyhole : ShieldCheck;
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${value === 'restricted' ? 'font-medium text-primary' : 'text-muted'}`}
    >
      <Icon size={15} className="shrink-0" aria-hidden="true" />
      {datasetSecurityLabel(value)}
    </span>
  );
}

export default function DatasetBasicInfo({ dataset, current, version }) {
  const [downloading, setDownloading] = useState(false);
  const security = normalizeDatasetSecurity(dataset);
  const StatusIcon = dataset.active ? CircleCheck : CircleMinus;
  async function download() {
    if (downloading || !current?.fileAssetId) return;
    setDownloading(true);
    try {
      const artifact = await readMockArtifact('files', current.fileAssetId);
      if (!artifact?.blob) throw new Error('원본 파일을 찾을 수 없습니다.');
      const url = URL.createObjectURL(artifact.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = current.fileName || artifact.name || dataset.name;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      toast.error(error.message || '파일을 다운로드할 수 없습니다.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-8 border-t border-border pt-7">
      <DatasetFormSection
        title="기본 정보"
        description="데이터셋의 이름과 분류, 출처 정보를 확인합니다."
      >
        <InfoRows
          rows={[
            ['데이터셋 이름', dataset.name],
            ['데이터셋 용도', datasetPurposes[getDatasetPurpose(dataset)]],
            ['소유 범위', dataset.scope === 'public' ? '공용' : '교수자 소유'],
            ['분야', dataset.category],
            ['데이터 유형', dataset.type],
            ['출처 기관', dataset.source || '미등록'],
            [
              '출처 URL',
              dataset.sourceUrl ? (
                <a
                  href={dataset.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all underline"
                >
                  {dataset.sourceUrl}
                </a>
              ) : (
                '미등록'
              ),
            ],
            ['설명', dataset.description || '등록된 설명이 없습니다.'],
          ]}
        />
      </DatasetFormSection>
      <DatasetFormSection
        title="파일 정보"
        description="현재 등록된 데이터 파일과 버전 정보를 확인합니다."
      >
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-soft-blue text-primary">
            <FileSpreadsheet size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-all text-sm font-medium text-text">
              {current?.fileName || '파일 미등록'}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted">
              <span>{dataset.fileFormat || current?.fileFormat || '형식 미등록'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatFileSize(dataset.fileSize ?? current?.fileSize)}</span>
              <span aria-hidden="true">·</span>
              <span>{version}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={download}
            disabled={downloading || !current?.fileAssetId}
            aria-label={
              downloading
                ? '파일 다운로드 준비 중'
                : `${current?.fileName || '데이터 파일'} 다운로드`
            }
            title="원본 파일 다운로드"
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
          </button>
        </div>
        <InfoRows
          rows={[
            ['파일 형식', dataset.fileFormat || current?.fileFormat || '미등록'],
            ['현재 버전', version],
          ]}
        />
      </DatasetFormSection>
      <DatasetFormSection title="관리 정보" description="데이터셋의 등록 정보와 상태를 확인합니다.">
        <InfoRows
          rows={[
            ['등록자', dataset.registeredBy || '미등록'],
            ['등록일', formatDatasetDate(dataset.createdAt)],
            [
              '상태',
              <span
                className={`inline-flex items-center gap-1.5 ${dataset.active ? 'font-medium text-primary' : 'text-muted'}`}
              >
                <StatusIcon size={15} aria-hidden="true" />
                {dataset.active ? '활성' : '비활성'}
              </span>,
            ],
          ]}
        />
      </DatasetFormSection>
      <DatasetFormSection
        title="활용 및 보안 설정"
        description="데이터의 공유와 분석 결과의 활용 정책입니다."
      >
        <InfoRows
          rows={[
            ['학생 원본 다운로드', <SecurityValue value={security.rawDownloadPolicy} />],
            ['분석 결과 공유', <SecurityValue value={security.resultUsePolicy} />],
            ['분석 결과 파일 출력', <SecurityValue value={security.resultUsePolicy} />],
            ['활용 및 반출 제한 조건', security.usageRestrictions || '추가 조건 없음'],
          ]}
        />
      </DatasetFormSection>
    </div>
  );
}
