import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import PageActionBar from '../../../layout/PageActionBar';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDataset, useDeleteDataset } from '../../../hooks/useDatasets';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import { destructiveButtonClass } from '../../../components/buttons/buttonStyles';
import DatasetBasicInfo from './DatasetBasicInfo';
import DatasetQueryState from './components/DatasetQueryState';

export default function DatasetDetailPage() {
  const { listPath } = useDatasetAccess();
  const { datasetId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = useDataset(datasetId);
  const { mutateAsync: deleteDataset, isPending: deleting } = useDeleteDataset();
  const [confirming, setConfirming] = useState(false);
  const deletingRef = useRef(false);
  const listState = { datasetListState: location.state?.datasetListState };
  const detailPath = `${listPath}/${encodeURIComponent(datasetId)}`;

  async function confirmDelete() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    try {
      await deleteDataset(datasetId);
      toast.success('데이터셋이 삭제되었습니다.');
      navigate(listPath, { replace: true, state: listState });
    } catch (error) {
      toast.error(getApiErrorMessage(error, '데이터셋을 삭제하지 못했습니다.'));
    } finally {
      deletingRef.current = false;
    }
  }

  const dataset = query.data;
  return (
    <section aria-label="데이터셋 상세" className="space-y-5">
      <header className="flex min-w-0 items-start gap-3">
        <Link
          to={listPath}
          state={listState}
          aria-label="데이터셋 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 break-words pt-1 text-xl font-semibold text-text">
          {dataset?.name || '데이터셋 상세'}
        </h1>
      </header>
      {query.isPending || query.isError ? (
        <DatasetQueryState query={query} />
      ) : (
        <>
          <DatasetBasicInfo
            dataset={{ ...dataset, fileSize: dataset.file_size }}
            current={{ fileName: dataset.file_name, fileSize: dataset.file_size }}
            allowDownload={false}
          />
          <PageActionBar label="데이터셋 관리 작업">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirming(true)}
              className={destructiveButtonClass}
            >
              삭제
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => navigate(`${detailPath}/edit${location.search}`, { state: listState })}
              className="h-9 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:opacity-60"
            >
              수정
            </button>
          </PageActionBar>
          {confirming && (
            <DeleteConfirmDialog
              name={dataset.name}
              entityLabel="데이터셋"
              pending={deleting}
              onCancel={() => {
                if (!deletingRef.current) setConfirming(false);
              }}
              onConfirm={confirmDelete}
            />
          )}
        </>
      )}
    </section>
  );
}
