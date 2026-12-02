import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../components/forms/StatusToggle';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  datasetCategories,
  datasetTypes,
  formatDatasetDate,
  formatFileSize,
  getDatasetScope,
  makeVersion,
} from './datasetData';
import DatasetFileUpload from './components/DatasetFileUpload';
import DatasetPreview from './DatasetPreview';
import DatasetVersions from './DatasetVersions';
import DatasetMissions from './DatasetMissions';

const inputClass =
  'h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary';
const primaryButton =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60';
const tabs = [
  { key: 'info', label: '정보 수정' },
  { key: 'preview', label: '데이터 미리보기' },
  { key: 'profile', label: '프로파일링' },
  { key: 'versions', label: '버전 관리' },
  { key: 'missions', label: '사용 미션' },
];

export default function DatasetDialog({
  dataset,
  onSave,
  onDelete,
  onAddVersion,
  onRestoreVersion,
  onClose,
}) {
  const dialogRef = useRef(null);
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile.username || state.name);
  const [category, setCategory] = useState(dataset?.category ?? '');
  const [type, setType] = useState(dataset?.type ?? '');
  const [active, setActive] = useState(dataset?.active ?? true);
  const [tab, setTab] = useState('info');
  const [busy, setBusy] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileReading, setFileReading] = useState(false);
  const isBusy = busy || fileReading;
  const [confirmDelete, setConfirmDelete] = useState(false);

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
      form.elements.namedItem('source').setCustomValidity('출처를 입력해 주세요.');
      form.reportValidity();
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
      const now = new Date().toISOString();
      let version;
      if (!dataset) {
        version = makeVersion(fileData, [], account, '최초 등록');
      }
      onSave({
        ...dataset,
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
        className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${dataset ? 'max-w-4xl' : 'max-w-3xl'} overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40`}
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id="dataset-dialog-title" className="text-lg font-semibold">
            {dataset ? '데이터셋 관리' : '데이터셋 등록'}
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
        {dataset && (
          <nav
            aria-label="데이터셋 상세 메뉴"
            className="flex shrink-0 gap-5 overflow-x-auto border-b border-border px-6"
          >
            {tabs.map(item => (
              <button
                key={item.key}
                type="button"
                aria-pressed={tab === item.key}
                onClick={() => setTab(item.key)}
                className={`shrink-0 cursor-pointer border-b-2 py-3 text-sm font-medium ${tab === item.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text'}`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
        <div className="min-h-0 overflow-y-auto px-6 py-5">
          <form id="dataset-info-form" onSubmit={submit} hidden={tab !== 'info'}>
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
              <div>
                <label htmlFor="dataset-source" className="mb-2 block text-sm font-medium">
                  출처{' '}
                  <span className="text-error" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="dataset-source"
                  name="source"
                  required
                  onChange={event => event.target.setCustomValidity('')}
                  defaultValue={dataset?.source ?? ''}
                  placeholder="데이터 제공 기관"
                  className={inputClass}
                />
              </div>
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
              {dataset && (
                <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-3">
                  {[
                    ['등록자', dataset.registeredBy],
                    ['등록일', formatDatasetDate(dataset.createdAt)],
                    ['버전', dataset.version ? `v${dataset.version}` : '미등록'],
                    ['파일 크기', formatFileSize(dataset.fileSize)],
                    ['파일 형식', dataset.fileFormat || '미등록'],
                    [
                      '행·열 개수',
                      dataset.rowCount !== null && dataset.rowCount !== undefined
                        ? `${dataset.rowCount}행 · ${dataset.columnCount}열`
                        : '미등록',
                    ],
                    ['소유 범위', dataset.scope === 'public' ? '공용' : '교수자 소유'],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted">{label}</dt>
                      <dd className="mt-1">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </fieldset>
          </form>
          {dataset && tab === 'preview' && <DatasetPreview dataset={dataset} />}
          {dataset && tab === 'profile' && <DatasetPreview dataset={dataset} profiling />}
          {dataset && tab === 'versions' && (
            <DatasetVersions
              dataset={dataset}
              onAddVersion={onAddVersion}
              onRestoreVersion={onRestoreVersion}
            />
          )}
          {dataset && tab === 'missions' && <DatasetMissions dataset={dataset} />}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-6 py-4">
          {dataset && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={isBusy}
              className="h-9 cursor-pointer rounded-lg bg-error px-4 text-sm font-semibold text-surface hover:bg-error/90"
            >
              삭제
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className={secondaryButtonClass}
            >
              {tab === 'info' ? '취소' : '닫기'}
            </button>
            {tab === 'info' && (
              <button
                type="submit"
                form="dataset-info-form"
                disabled={isBusy}
                className={primaryButton}
              >
                {fileReading ? '파일 검증 중' : busy ? '저장 중' : dataset ? '저장' : '등록'}
              </button>
            )}
          </div>
        </footer>
      </dialog>
      {confirmDelete && (
        <DeleteConfirmDialog
          name={dataset.name}
          entityLabel="데이터셋"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            try {
              onDelete();
              toast.success('데이터셋이 삭제되었습니다.');
              onClose();
            } catch (error) {
              toast.error(error.message);
            }
          }}
        />
      )}
    </ModalPortal>
  );
}
