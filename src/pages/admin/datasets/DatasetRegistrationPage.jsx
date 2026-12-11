import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import DatasetForm from './DatasetForm';
import { getDatasetListPath } from '../../../routes/datasetNavigation';
import { datasetPurposes } from './datasetPurpose';

export default function DatasetRegistrationPage({ purpose }) {
  const location = useLocation();
  const selectedPurpose = purpose ?? location.state?.datasetListState?.purpose ?? 'practice';
  const { actor, listPath, isProfessor } = useDatasetAccess(selectedPurpose);
  const navigate = useNavigate();
  const addDataset = useDatasetsStore(state => state.addDataset);
  const listState = { datasetListState: location.state?.datasetListState };

  return (
    <section aria-labelledby="dataset-registration-title" className="space-y-5">
      <header className="flex items-center gap-3">
        <Link
          to={listPath}
          state={listState}
          aria-label="데이터셋 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 id="dataset-registration-title" className="text-xl font-semibold text-text">
          {datasetPurposes[selectedPurpose === 'linkage' ? 'linkage' : 'practice']} 등록
        </h1>
      </header>
      <DatasetForm
        initialPurpose={selectedPurpose === 'linkage' ? 'linkage' : 'practice'}
        onSave={addDataset}
        onClose={() => navigate(listPath, { state: listState })}
        onSuccess={dataset =>
          navigate(getDatasetListPath(actor.role, dataset.purpose), {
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
