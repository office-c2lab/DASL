import { Navigate, useLocation } from 'react-router-dom';
import { getDatasetListPath } from './datasetNavigation';

export default function DatasetListRedirect({ role }) {
  const location = useLocation();
  const legacyPath = location.pathname.slice(`/${role}/datasets`.length).replace(/^\/+/, '');
  const suffix = legacyPath.replace(/^practice(?:\/|$)/, '');
  const target = suffix && suffix !== 'profiling' ? `/${suffix}` : '';
  return (
    <Navigate
      to={`${getDatasetListPath(role)}${target}${location.search}${location.hash}`}
      state={location.state}
      replace
    />
  );
}
