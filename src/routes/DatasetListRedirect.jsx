import { Navigate, useLocation } from 'react-router-dom';
import { getDatasetListPath } from './datasetNavigation';

export default function DatasetListRedirect({ role }) {
  const location = useLocation();
  return (
    <Navigate
      to={getDatasetListPath(role, location.state?.datasetListState?.purpose)}
      state={location.state}
      replace
    />
  );
}
