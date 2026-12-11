import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getDatasetListPath } from '../../../routes/datasetNavigation';
import { canManageDataset, canViewDataset } from './datasetAccess';
import { datasetPurposes, getDatasetPurpose } from './datasetPurpose';
import DatasetForm from './DatasetForm';

export default function DatasetEditPage({ purpose }) {
  const { actor, listPath } = useDatasetAccess(purpose);
  const { datasetId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dataset = useDatasetsStore(state => state.datasets.find(item => item.id === datasetId));
  const updateDataset = useDatasetsStore(state => state.updateDataset);
  const listState = { datasetListState: location.state?.datasetListState };
  const detailPath = dataset
    ? `${getDatasetListPath(actor.role, getDatasetPurpose(dataset))}/${encodeURIComponent(dataset.id)}`
    : listPath;

  if (!canManageDataset(dataset, actor))
    return (
      <section aria-label="데이터셋 수정 권한 없음" className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">데이터셋을 찾을 수 없거나 수정 권한이 없습니다.</p>
        <Link
          to={canViewDataset(dataset, actor) ? detailPath : listPath}
          state={listState}
          className={secondaryButtonClass}
        >
          {canViewDataset(dataset, actor) ? '상세로 돌아가기' : '목록으로 돌아가기'}
        </Link>
      </section>
    );

  if (location.pathname !== `${detailPath}/edit`)
    return <Navigate to={`${detailPath}/edit${location.search}`} replace state={listState} />;

  function returnToDetail(saved = dataset) {
    navigate(
      `${getDatasetListPath(actor.role, getDatasetPurpose(saved))}/${encodeURIComponent(saved.id)}${location.search}`,
      {
        replace: true,
        state: {
          datasetListState: {
            ...location.state?.datasetListState,
            purpose: getDatasetPurpose(saved),
          },
        },
      }
    );
  }

  return (
    <section aria-labelledby="dataset-edit-title" className="space-y-8">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={`${detailPath}${location.search}`}
          state={listState}
          aria-label="데이터셋 상세로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 id="dataset-edit-title" className="pt-1 text-xl font-semibold text-text">
            {datasetPurposes[getDatasetPurpose(dataset)]} 수정
          </h1>
          <p className="mt-2 break-words text-sm leading-6 text-muted">
            {dataset.name}의 기본 정보와 활용 범위를 수정합니다.
          </p>
        </div>
        <p className="mt-2 shrink-0 text-xs text-muted">
          <span aria-hidden="true" className="font-semibold text-primary">
            *
          </span>{' '}
          필수 입력
        </p>
      </header>
      <DatasetForm
        key={dataset.id}
        dataset={dataset}
        onSave={updateDataset}
        onClose={() => returnToDetail()}
        onSuccess={returnToDetail}
      />
    </section>
  );
}
