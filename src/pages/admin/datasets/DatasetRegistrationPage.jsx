import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import DatasetForm from './DatasetForm';

export default function DatasetRegistrationPage() {
  const { basePath, isProfessor } = useDatasetAccess();
  const location = useLocation();
  const navigate = useNavigate();
  const addDataset = useDatasetsStore(state => state.addDataset);
  const listState = { datasetListState: location.state?.datasetListState };

  return (
    <section aria-labelledby="dataset-registration-title" className="space-y-5">
      <header className="flex items-center gap-3">
        <Link
          to={basePath}
          state={listState}
          aria-label="데이터셋 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 id="dataset-registration-title" className="text-xl font-semibold text-text">
          데이터셋 등록
        </h1>
      </header>
      <DatasetForm
        initialPurpose={
          location.state?.datasetListState?.purpose === 'linkage' ? 'linkage' : 'practice'
        }
        onSave={addDataset}
        onClose={() => navigate(basePath, { state: listState })}
        onSuccess={dataset =>
          navigate(basePath, {
            replace: true,
            state: {
              datasetListState: { scope: isProfessor ? 'mine' : 'all', purpose: dataset.purpose },
            },
          })
        }
      />
    </section>
  );
}
