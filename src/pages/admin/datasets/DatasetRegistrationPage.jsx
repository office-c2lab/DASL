import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import DatasetForm from './DatasetForm';
import { getDatasetListPath } from '../../../routes/datasetNavigation';

export default function DatasetRegistrationPage() {
  const location = useLocation();
  const { actor, listPath, isProfessor } = useDatasetAccess();
  const navigate = useNavigate();
  const addDataset = useDatasetsStore(state => state.addDataset);
  const listState = { datasetListState: location.state?.datasetListState };

  return (
    <section aria-labelledby="dataset-registration-title" className="space-y-8">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={listPath}
          state={listState}
          aria-label="데이터셋 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 id="dataset-registration-title" className="pt-1 text-xl font-semibold text-text">
            데이터셋 등록
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {isProfessor
              ? '새로운 자료를 내 데이터셋에 등록합니다.'
              : '새로운 자료를 공용 데이터셋에 등록합니다.'}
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
        onSave={addDataset}
        onClose={() => navigate(listPath, { state: listState })}
        onSuccess={() =>
          navigate(getDatasetListPath(actor.role), {
            replace: true,
            state: {
              datasetListState: { scope: isProfessor ? 'mine' : 'all' },
            },
          })
        }
      />
    </section>
  );
}
