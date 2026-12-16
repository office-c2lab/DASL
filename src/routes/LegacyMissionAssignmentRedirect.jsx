import { Navigate, useLocation, useParams } from 'react-router-dom';
import {
  getProfessorMissionPath,
  professorMissionListPath,
  getMissionListNavigationState,
} from './professorMissionNavigation';

export default function LegacyMissionAssignmentRedirect() {
  const { missionId } = useParams();
  const location = useLocation();
  return (
    <Navigate
      to={missionId ? getProfessorMissionPath(missionId) : professorMissionListPath}
      state={getMissionListNavigationState(location.state)}
      replace
    />
  );
}
