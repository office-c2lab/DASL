import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDataset, useUpdateDataset } from '../../../hooks/useDatasets';
import DatasetForm from './DatasetForm';
import DatasetQueryState from './components/DatasetQueryState';

export default function DatasetEditPage() {
  const { listPath } = useDatasetAccess();
  const { datasetId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = useDataset(datasetId);
  const { mutateAsync: updateDataset } = useUpdateDataset();
  const dataset = query.data;
  const detailPath = `${listPath}/${encodeURIComponent(datasetId)}`;
  const listState = { datasetListState: location.state?.datasetListState };

  function returnToDetail() {
    navigate(`${detailPath}${location.search}`, { replace: true, state: listState });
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
            데이터셋 수정
          </h1>
          {dataset && (
            <p className="mt-2 break-words text-sm leading-6 text-muted">
              {dataset.name}의 정보와 데이터 파일을 수정합니다.
            </p>
          )}
        </div>
      </header>
      {query.isPending || query.isError ? (
        <DatasetQueryState query={query} />
      ) : (
        <DatasetForm
          key={dataset.id}
          remote
          dataset={dataset}
          onSave={updateDataset}
          onClose={returnToDetail}
          onSuccess={returnToDetail}
        />
      )}
    </section>
  );
}
