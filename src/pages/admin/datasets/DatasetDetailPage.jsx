import { useState } from 'react';
import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageActionBar from '../../../layout/PageActionBar';
import { toast } from 'sonner';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { canManageDataset, canViewDataset } from './datasetAccess';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { formatDatasetDate, formatFileSize, formatVersion } from './datasetData';
import DatasetDialog from './DatasetDialog';
import DatasetPreview from './DatasetPreview';
import DatasetVersions from './DatasetVersions';
import DatasetMissions from './DatasetMissions';
import { datasetSecurityLabel, normalizeDatasetSecurity } from './datasetSecurity';
import { datasetPurposes, getDatasetPurpose } from './datasetPurpose';
import { getDatasetListPath } from '../../../routes/datasetNavigation';

const tabs = [
  { key: 'info', label: '기본 정보' },
  { key: 'preview', label: '데이터 미리보기' },
  { key: 'profile', label: '프로파일링' },
  { key: 'versions', label: '버전 이력' },
  { key: 'missions', label: '사용 미션' },
];

export default function DatasetDetailPage({ purpose }) {
  const { actor, listPath } = useDatasetAccess(purpose);
  const { datasetId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const dataset = useDatasetsStore(state => state.datasets.find(item => item.id === datasetId));
  const updateDataset = useDatasetsStore(state => state.updateDataset);
  const deleteDataset = useDatasetsStore(state => state.deleteDataset);
  const addVersion = useDatasetsStore(state => state.addVersion);
  const restoreVersion = useDatasetsStore(state => state.restoreVersion);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const tab = tabs.some(item => item.key === params.get('tab')) ? params.get('tab') : 'info';
  const listState = { datasetListState: location.state?.datasetListState };
  const canManage = canManageDataset(dataset, actor);
  if (!canViewDataset(dataset, actor))
    return (
      <section className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="mb-4 text-muted">데이터셋을 찾을 수 없습니다.</p>
        <Link to={listPath} state={listState} className={secondaryButtonClass}>
          목록으로 돌아가기
        </Link>
      </section>
    );
  const actualPurpose = getDatasetPurpose(dataset);
  const canonicalPath = `${getDatasetListPath(actor.role, actualPurpose)}/${encodeURIComponent(dataset.id)}`;
  if (location.pathname !== canonicalPath)
    return (
      <Navigate
        to={`${canonicalPath}${location.search}`}
        replace
        state={{
          datasetListState: { ...location.state?.datasetListState, purpose: actualPurpose },
        }}
      />
    );
  const current = dataset.versions.find(version => version.id === dataset.currentVersionId);
  const rows = dataset.rowCount ?? current?.rowCount;
  const columns = dataset.columnCount ?? current?.columnCount;
  const version = current
    ? formatVersion(current)
    : dataset.version
      ? `v${dataset.version}`
      : '버전 미등록';
  const stats = [
    ['전체 행', rows === undefined || rows === null ? '미등록' : rows.toLocaleString('ko-KR')],
    ['전체 컬럼', columns ?? '미등록'],
    ['파일 크기', formatFileSize(dataset.fileSize ?? current?.fileSize)],
    ['사용 미션', `${dataset.missions.length}개`],
  ];
  const security = normalizeDatasetSecurity(dataset);
  const information = [
    ['데이터셋 이름', dataset.name],
    ['데이터셋 용도', datasetPurposes[getDatasetPurpose(dataset)]],
    ['분야', dataset.category],
    ['데이터 유형', dataset.type],
    ['출처', dataset.source || '미등록'],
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
    ['파일 형식', dataset.fileFormat || '미등록'],
    ['버전', version],
    ['등록자', dataset.registeredBy],
    ['등록일', formatDatasetDate(dataset.createdAt)],
    ['상태', dataset.active ? '활성' : '비활성'],
    ['소유 범위', dataset.scope === 'public' ? '공용' : '교수자 소유'],
    ['설명', dataset.description || '등록된 설명이 없습니다.'],
    ['학생 원본 다운로드', datasetSecurityLabel(security.rawDownloadPolicy)],
    ['분석 결과 공유', datasetSecurityLabel(security.resultUsePolicy)],
    ['분석 결과 파일 출력', datasetSecurityLabel(security.resultUsePolicy)],
    ['활용 및 반출 제한 조건', dataset.usageRestrictions || '추가 조건 없음'],
  ];
  return (
    <section aria-label="데이터셋 상세" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Link
            to={listPath}
            state={listState}
            aria-label="데이터셋 목록으로 돌아가기"
            className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <div className="flex min-h-10 min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="break-words text-xl font-semibold text-text">{dataset.name}</h1>
            <p className="break-all text-sm text-muted">
              {current?.fileName || '파일 미등록'} · {version}
            </p>
          </div>
        </div>
      </div>
      <nav
        aria-label="데이터셋 상세 메뉴"
        className="flex gap-5 overflow-x-auto border-b border-border"
      >
        {tabs.map(item => (
          <button
            key={item.key}
            type="button"
            aria-pressed={tab === item.key}
            onClick={() => setParams({ tab: item.key }, { replace: true, state: location.state })}
            className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium ${tab === item.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text'}`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {tab === 'info' && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-1 text-xl font-semibold text-text">{value}</p>
            </div>
          ))}
        </div>
      )}
      <div
        className={
          tab === 'profile'
            ? 'min-w-0'
            : 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5'
        }
      >
        {tab === 'info' && (
          <dl className="divide-y divide-border">
            {information.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col gap-2 py-4 text-sm first:pt-0 last:pb-0 sm:flex-row sm:gap-5"
              >
                <dt className="shrink-0 whitespace-nowrap text-muted sm:w-44">{label}</dt>
                <dd className="min-w-0 flex-1 whitespace-pre-wrap break-words text-text">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {tab === 'preview' && <DatasetPreview dataset={dataset} />}
        {tab === 'profile' && <DatasetPreview dataset={dataset} profiling />}
        {tab === 'versions' && (
          <DatasetVersions
            dataset={dataset}
            readOnly={!canManage}
            onAddVersion={(data, note) => addVersion(dataset.id, data, note)}
            onRestoreVersion={versionId => restoreVersion(dataset.id, versionId)}
          />
        )}
        {tab === 'missions' && <DatasetMissions dataset={dataset} />}
      </div>
      {canManage && (
        <PageActionBar label="데이터셋 관리 작업">
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-error px-4 text-sm font-semibold text-surface hover:bg-error/90"
          >
            삭제
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue"
          >
            수정
          </button>
        </PageActionBar>
      )}
      {editing && canManage && (
        <DatasetDialog dataset={dataset} onClose={() => setEditing(false)} onSave={updateDataset} />
      )}
      {deleting && canManage && (
        <DeleteConfirmDialog
          name={dataset.name}
          entityLabel="데이터셋"
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            try {
              deleteDataset(dataset.id);
              toast.success('데이터셋이 삭제되었습니다.');
              navigate(listPath, { state: listState, replace: true });
            } catch (error) {
              toast.error(error.message);
            }
          }}
        />
      )}
    </section>
  );
}
