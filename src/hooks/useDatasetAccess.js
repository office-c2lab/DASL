import { useAuthStore } from '../stores/useAuthStore';
import { getDatasetActor } from '../pages/admin/datasets/datasetAccess';
import { getDatasetListPath } from '../routes/datasetNavigation';

export default function useDatasetAccess(purpose) {
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => getDatasetActor(state).account);
  return {
    actor: { role, account },
    basePath: `/${role}/datasets`,
    listPath: getDatasetListPath(role, purpose),
    isProfessor: role === 'professor',
  };
}
