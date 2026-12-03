import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../components/forms/StatusToggle';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import { datasetCategories, datasetTypes, getDatasetScope, makeVersion } from './datasetData';
import DatasetFileUpload from './components/DatasetFileUpload';
import DatasetInstitutionField from './components/DatasetInstitutionField';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { canViewDataset } from './datasetAccess';
import { getDatasetInstitutions } from './datasetInstitutions';
import { useSecurityPolicyStore } from '../../../stores/useSecurityPolicyStore';
import DatasetSecurityFields from './components/DatasetSecurityFields';
import { normalizeDatasetSecurity, validateDatasetSecurity } from './datasetSecurity';

const inputClass =
  'h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary';
const primaryButton =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60';

export default function DatasetDialog({ dataset, onSave, onClose }) {
  const dialogRef = useRef(null);
  const { actor } = useDatasetAccess();
  const datasets = useDatasetsStore(state => state.datasets);
  const institutions = getDatasetInstitutions(datasets.filter(item => canViewDataset(item, actor)));
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile.username || state.name);
  const [category, setCategory] = useState(dataset?.category ?? '');
  const [type, setType] = useState(dataset?.type ?? '');
  const [active, setActive] = useState(dataset?.active ?? true);
  const policy = useSecurityPolicyStore(state => state.policy);
  const [security, setSecurity] = useState(() => normalizeDatasetSecurity(dataset));
  const [busy, setBusy] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileReading, setFileReading] = useState(false);
  const isBusy = busy || fileReading;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (isBusy) return;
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
      toast.error('출처 기관을 선택하거나 입력해 주세요.');
      form.querySelector('[aria-label="출처 기관"]')?.focus();
      return;
    }
    if (!category || !type) {
      toast.error(!category ? '분야를 선택해 주세요.' : '데이터 유형을 선택해 주세요.');
      form.querySelector(`[aria-label="${!category ? '분야' : '데이터 유형'}"]`)?.focus();
      return;
    }
    if (!dataset && !fileData) {
      toast.error('데이터 파일을 선택하고 검증을 완료해 주세요.');
      return;
    }
    setBusy(true);
    try {
      const securityValues = validateDatasetSecurity(security, policy);
      const now = new Date().toISOString();
      let version;
      if (!dataset) {
        version = makeVersion(fileData, [], account, '최초 등록');
      }
      onSave({
        ...dataset,
        ...securityValues,
        id: dataset?.id ?? crypto.randomUUID(),
        name,
        source,
        sourceUrl: String(values.get('sourceUrl')).trim(),
        description: String(values.get('description')).trim(),
        category,
        type,
        active: dataset ? active : true,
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
      });
      toast.success(dataset ? '데이터셋 정보가 저장되었습니다.' : '데이터셋이 등록되었습니다.');
      onClose();
    } catch (error) {
      toast.error(error.message || '데이터셋을 저장할 수 없습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby="dataset-dialog-title"
        onCancel={event => {
          event.preventDefault();
          if (!isBusy) onClose();
        }}
        className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40`}
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id="dataset-dialog-title" className="text-lg font-semibold">
            {dataset ? '데이터셋 수정' : '데이터셋 등록'}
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
        <div className="min-h-0 overflow-y-auto px-6 py-5">
          <form id="dataset-info-form" onSubmit={submit}>
            <fieldset disabled={busy} className="space-y-4">
              {!dataset && (
                <DatasetFileUpload
                  value={fileData}
                  onChange={setFileData}
                  onBusyChange={setFileReading}
                  disabled={busy}
                />
              )}
              <div>
                <label htmlFor="dataset-name" className="mb-2 block text-sm font-medium">
                  데이터셋 이름{' '}
                  <span aria-hidden="true" className="text-error">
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium" aria-hidden="true">
                    분야{' '}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </p>
                  <CustomDropdown
                    ariaLabel="분야"
                    value={category}
                    onChange={setCategory}
                    options={[
                      { value: '', label: '분야 선택', disabled: true },
                      ...datasetCategories.map(value => ({ value, label: value })),
                    ]}
                    required
                    disabled={isBusy}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium" aria-hidden="true">
                    데이터 유형{' '}
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  </p>
                  <CustomDropdown
                    ariaLabel="데이터 유형"
                    value={type}
                    onChange={setType}
                    options={[
                      { value: '', label: '유형 선택', disabled: true },
                      ...datasetTypes.map(value => ({ value, label: value })),
                    ]}
                    required
                    disabled={isBusy}
                  />
                </div>
              </div>
              <DatasetInstitutionField
                initialValue={dataset?.source ?? ''}
                institutions={institutions}
                disabled={isBusy}
              />
              <div>
                <label htmlFor="dataset-source-url" className="mb-2 block text-sm font-medium">
                  출처 URL <span className="text-muted">(선택)</span>
                </label>
                <input
                  id="dataset-source-url"
                  name="sourceUrl"
                  type="url"
                  pattern="https?://.+"
                  title="HTTP 또는 HTTPS URL을 입력해 주세요."
                  defaultValue={dataset?.sourceUrl ?? ''}
                  placeholder="https://"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="dataset-description" className="mb-2 block text-sm font-medium">
                  설명 <span className="text-muted">(선택)</span>
                </label>
                <textarea
                  id="dataset-description"
                  name="description"
                  rows={1}
                  defaultValue={dataset?.description ?? ''}
                  placeholder="데이터셋에 대한 설명을 입력해 주세요."
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
                />
              </div>
              <DatasetSecurityFields
                value={security}
                onChange={setSecurity}
                policy={policy}
                disabled={isBusy}
              />
              {dataset && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium">상태</span>
                  <StatusToggle
                    label="데이터셋 활성 상태"
                    checked={active}
                    onChange={setActive}
                    showState={false}
                    disabled={isBusy}
                  />
                </div>
              )}
            </fieldset>
          </form>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-6 py-4">
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className={secondaryButtonClass}
            >
              취소
            </button>
            <button
              type="submit"
              form="dataset-info-form"
              disabled={isBusy}
              className={primaryButton}
            >
              {fileReading ? '파일 검증 중' : busy ? '저장 중' : dataset ? '저장' : '등록'}
            </button>
          </div>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
