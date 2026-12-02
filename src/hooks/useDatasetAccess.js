import { useAuthStore } from '../stores/useAuthStore';
import { getDatasetActor } from '../pages/admin/datasets/datasetAccess';

export default function useDatasetAccess() {
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => getDatasetActor(state).account);
  return {
    actor: { role, account },
    basePath: `/${role}/datasets`,
    isProfessor: role === 'professor',
  };
}
