import { useId, useState } from 'react';
import { toast } from 'sonner';
import { FileSpreadsheet } from 'lucide-react';
import DatasetFormSection from './components/DatasetFormSection';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import StatusToggle from '../../../components/forms/StatusToggle';
import PageActionBar from '../../../layout/PageActionBar';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { useAuthStore } from '../../../stores/useAuthStore';
import {
  datasetCategories,
  datasetTypes,
  getDatasetScope,
  makeVersion,
  formatFileSize,
  formatVersion,
} from './datasetData';
import DatasetFileUpload from './components/DatasetFileUpload';
import DatasetInstitutionField from './components/DatasetInstitutionField';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { canViewDataset } from './datasetAccess';
import { getDatasetInstitutions } from './datasetInstitutions';
import DatasetSecurityFields from './components/DatasetSecurityFields';
import { normalizeDatasetSecurity } from './datasetSecurity';
import { datasetPurposes, getDatasetPurpose } from './datasetPurpose';

const inputClass =
  'h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary';
const primaryButton =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60';

export default function DatasetForm({
  dataset,
  onSave,
  onClose,
  onSuccess = onClose,
  initialPurpose = 'practice',
}) {
  const formId = useId();
  const { actor } = useDatasetAccess();
  const datasets = useDatasetsStore(state => state.datasets);
  const institutions = getDatasetInstitutions(datasets.filter(item => canViewDataset(item, actor)));
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile.username || state.name);
  const [category, setCategory] = useState(dataset?.category ?? '');
  const [type, setType] = useState(dataset?.type ?? '');
  const [editablePurpose, setPurpose] = useState(getDatasetPurpose(dataset));
  const purpose = dataset ? editablePurpose : initialPurpose;
  const [active, setActive] = useState(dataset?.active ?? true);
  const [security, setSecurity] = useState(() => normalizeDatasetSecurity(dataset));
  const [busy, setBusy] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileReading, setFileReading] = useState(false);
  const isBusy = busy || fileReading;
  const currentVersion = dataset?.versions.find(version => version.id === dataset.currentVersionId);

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
      const securityValues = normalizeDatasetSecurity(security);
      const now = new Date().toISOString();
      let version;
      if (!dataset) {
        version = makeVersion(fileData, [], account, '최초 등록');
      }
      const saved = {
        ...dataset,
        ...securityValues,
        id: dataset?.id ?? crypto.randomUUID(),
        name,
        source,
        sourceUrl: String(values.get('sourceUrl')).trim(),
        description: String(values.get('description')).trim(),
        category,
        type,
        purpose,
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
      };
      await onSave(saved);
      toast.success(dataset ? '데이터셋 정보가 저장되었습니다.' : '데이터셋이 등록되었습니다.');
      onSuccess(saved);
    } catch (error) {
      toast.error(error.message || '데이터셋을 저장할 수 없습니다.');
    } finally {
      setBusy(false);
    }
  }

  const actions = (
    <>
      <button type="button" onClick={onClose} disabled={isBusy} className={secondaryButtonClass}>
        취소
      </button>
      <button type="submit" form={formId} disabled={isBusy} className={primaryButton}>
        {fileReading ? '파일 검증 중' : busy ? '저장 중' : dataset ? '저장' : '등록'}
      </button>
    </>
  );

  return (
    <>
      <div className="text-text">
        <form id={formId} onSubmit={submit}>
          <fieldset disabled={busy} className="min-w-0 space-y-8">
            <DatasetFormSection
              title="기본 정보"
              description="데이터셋을 식별할 이름과 분류, 출처를 입력해 주세요."
            >
              {dataset && (
                <div>
                  <p className="mb-2 text-sm font-medium" aria-hidden="true">
                    데이터셋 용도 <span className="text-primary">*</span>
                  </p>
                  <CustomDropdown
                    ariaLabel="데이터셋 용도"
                    required
                    value={purpose}
                    onChange={setPurpose}
                    options={Object.entries(datasetPurposes).map(([value, label]) => ({
                      value,
                      label,
                    }))}
                    disabled={isBusy}
                  />
                  <p className="mt-2 text-xs leading-5 text-muted">
                    {purpose === 'linkage'
                      ? '실습 결과와 결합할 연계 단계의 데이터입니다.'
                      : '프로파일링·보안 검토·전처리를 직접 수행할 데이터입니다.'}
                  </p>
                </div>
              )}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium" aria-hidden="true">
                    분야{' '}
                    <span className="text-primary" aria-hidden="true">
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
                    <span className="text-primary" aria-hidden="true">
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

              <div className="grid items-start gap-5 sm:grid-cols-2">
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
            <DatasetFormSection
              title="데이터 파일"
              description={
                dataset
                  ? '현재 사용 중인 파일과 버전 정보입니다. 파일 변경은 상세 화면의 버전 이력에서 새 버전을 등록해 주세요.'
                  : '분석에 사용할 원본 파일을 업로드해 주세요. 파일을 선택하면 형식과 구조를 검증합니다.'
              }
            >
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
                      <p className="mt-1 text-xs text-muted">
                        현재 버전 {currentVersion ? formatVersion(currentVersion) : '미등록'}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                      ['파일 형식', dataset.fileFormat || currentVersion?.fileFormat || '미등록'],
                      ['파일 크기', formatFileSize(dataset.fileSize ?? currentVersion?.fileSize)],
                      [
                        '전체 행',
                        (dataset.rowCount ?? currentVersion?.rowCount)?.toLocaleString('ko-KR') ??
                          '미등록',
                      ],
                      ['전체 컬럼', dataset.columnCount ?? currentVersion?.columnCount ?? '미등록'],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0 border-l border-border pl-4">
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="mt-1.5 break-words text-sm font-semibold text-text">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : (
                <DatasetFileUpload
                  value={fileData}
                  onChange={setFileData}
                  onBusyChange={setFileReading}
                  disabled={busy}
                  spacious
                />
              )}
            </DatasetFormSection>
            <DatasetFormSection
              title="활용 및 보안 정보"
              description="데이터 다운로드와 분석 결과의 활용 범위를 설정해 주세요."
            >
              <DatasetSecurityFields value={security} onChange={setSecurity} disabled={isBusy} />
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
            </DatasetFormSection>
          </fieldset>
        </form>
      </div>
      <PageActionBar label={dataset ? '데이터셋 수정 작업' : '데이터셋 등록 작업'}>
        <div className="flex w-full items-center justify-between gap-2">{actions}</div>
      </PageActionBar>
    </>
  );
}
