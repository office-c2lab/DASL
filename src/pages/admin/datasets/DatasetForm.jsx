import { v4 as uuidv4 } from 'uuid';
import { useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FileSpreadsheet } from 'lucide-react';
import DatasetFormSection from './components/DatasetFormSection';
import PageActionBar from '../../../layout/PageActionBar';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import { getDatasetScope, makeVersion } from './datasetData';
import DatasetFileUpload from './components/DatasetFileUpload';
import { normalizeDatasetSecurity } from './datasetSecurity';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';

const inputClass =
  'h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary';
const primaryButton =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60';

export default function DatasetForm({
  dataset,
  onSave,
  onClose,
  onSuccess = onClose,
  embedded = false,
  onBusyChange,
  remote = false,
  submitLabel,
}) {
  const formId = useId();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile.username || state.name);
  const [busy, setBusy] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileReading, setFileReading] = useState(false);
  const submittingRef = useRef(false);
  const isBusy = busy || fileReading;
  const currentVersion = remote
    ? { fileName: dataset?.file_name }
    : dataset?.versions.find(version => version.id === dataset.currentVersionId);

  useEffect(() => {
    onBusyChange?.(isBusy);
  }, [isBusy, onBusyChange]);

  async function submit(event) {
    event.preventDefault();
    if (isBusy || submittingRef.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get('name')).trim();
    if (!name) {
      form.elements.namedItem('name').setCustomValidity('데이터셋 이름을 입력해 주세요.');
      form.reportValidity();
      return;
    }
    const source = String(values.get('source')).trim();
    if (!source) {
      toast.error('출처를 입력해 주세요.');
      form.elements.namedItem('source')?.focus();
      return;
    }
    if ((!dataset || remote) && !fileData) {
      toast.error('데이터 파일을 선택하고 검증을 완료해 주세요.');
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      if (remote) {
        const result = await onSave({
          id: dataset?.id,
          name,
          source,
          description: String(values.get('description')).trim(),
          file: fileData.file,
        });
        toast.success(dataset ? '데이터셋 정보가 저장되었습니다.' : '데이터셋이 등록되었습니다.');
        onSuccess(result);
        return;
      }
      const securityValues = normalizeDatasetSecurity(dataset);
      const now = new Date().toISOString();
      let version;
      if (!dataset) {
        version = makeVersion(fileData, [], account, '최초 등록');
      }
      const saved = {
        ...dataset,
        ...securityValues,
        id: dataset?.id ?? uuidv4(),
        name,
        source,
        description: String(values.get('description')).trim(),
        active: dataset?.active ?? true,
        scope: dataset?.scope ?? getDatasetScope(role),
        ownerRole: dataset?.ownerRole ?? role,
        ownerAccount: dataset?.ownerAccount ?? account,
        registeredAccount: dataset?.registeredAccount ?? account,
        registeredBy: dataset?.registeredBy ?? account,
        createdAt: dataset?.createdAt ?? now,
        fileFormat: dataset?.fileFormat ?? fileData?.fileFormat,
        fileSize: dataset?.fileSize ?? fileData?.fileSize,
        rowCount: dataset?.rowCount ?? fileData?.rowCount,
        columnCount: dataset?.columnCount ?? fileData?.columnCount,
        version: dataset?.version ?? version?.version ?? null,
        missions: dataset?.missions ?? [],
        versions: dataset?.versions ?? [version],
        currentVersionId: dataset?.currentVersionId ?? version?.id ?? null,
      };
      const result = await onSave(saved, { fileData });
      toast.success(dataset ? '데이터셋 정보가 저장되었습니다.' : '데이터셋이 등록되었습니다.');
      onSuccess(result ?? saved);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '데이터셋을 저장할 수 없습니다.'));
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  const actions = (
    <>
      <button type="button" onClick={onClose} disabled={isBusy} className={secondaryButtonClass}>
        취소
      </button>
      <button type="submit" form={formId} disabled={isBusy} className={primaryButton}>
        {fileReading
          ? '파일 검증 중'
          : busy
            ? '저장 중'
            : (submitLabel ?? (dataset ? '저장' : '등록'))}
      </button>
    </>
  );

  return (
    <>
      <div
        className={embedded ? 'min-h-0 flex-1 overflow-y-auto px-6 py-5 text-text' : 'text-text'}
      >
        <form id={formId} onSubmit={submit}>
          <fieldset disabled={busy} className="min-w-0 space-y-8">
            <DatasetFormSection title="기본 정보">
              <div>
                <label htmlFor="dataset-name" className="mb-2 block text-sm font-medium">
                  데이터셋 이름{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </label>
                <input
                  id="dataset-name"
                  name="name"
                  required
                  defaultValue={dataset?.name ?? ''}
                  onChange={event => event.target.setCustomValidity('')}
                  placeholder="데이터셋 이름을 입력해 주세요."
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="dataset-source" className="mb-2 block text-sm font-medium">
                  출처{' '}
                  <span aria-hidden="true" className="text-primary">
                    *
                  </span>
                </label>
                <input
                  id="dataset-source"
                  name="source"
                  required
                  defaultValue={dataset?.source ?? ''}
                  placeholder="출처를 입력해 주세요."
                  className={inputClass}
                  disabled={isBusy}
                />
              </div>
              <div>
                <label htmlFor="dataset-description" className="mb-2 block text-sm font-medium">
                  설명 <span className="text-muted">(선택)</span>
                </label>
                <textarea
                  id="dataset-description"
                  name="description"
                  rows={3}
                  defaultValue={dataset?.description ?? ''}
                  placeholder="데이터셋에 대한 설명을 입력해 주세요."
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
                />
              </div>
            </DatasetFormSection>
            <DatasetFormSection title="데이터 파일">
              {dataset ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-4">
                    <FileSpreadsheet
                      size={24}
                      className="shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-all text-sm font-medium text-text">
                        {currentVersion?.fileName || '파일 미등록'}
                      </p>
                    </div>
                  </div>
                  <DatasetFileUpload
                    remote={remote}
                    label="변경할 데이터 파일"
                    value={fileData}
                    onChange={setFileData}
                    onBusyChange={setFileReading}
                    disabled={busy}
                    required={remote}
                    selectLabel="파일 변경"
                  />
                  {remote && (
                    <p className="text-sm text-muted">
                      수정할 때 데이터 파일을 다시 선택해 주세요.
                    </p>
                  )}
                </div>
              ) : (
                <DatasetFileUpload
                  remote={remote}
                  value={fileData}
                  onChange={setFileData}
                  onBusyChange={setFileReading}
                  disabled={busy}
                  spacious
                />
              )}
            </DatasetFormSection>
          </fieldset>
        </form>
      </div>
      {embedded ? (
        <footer
          aria-label="데이터셋 등록 작업"
          className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-surface px-6 py-4"
        >
          {actions}
        </footer>
      ) : (
        <PageActionBar label={dataset ? '데이터셋 수정 작업' : '데이터셋 등록 작업'}>
          <div className="flex w-full items-center justify-between gap-2">{actions}</div>
        </PageActionBar>
      )}
    </>
  );
}
