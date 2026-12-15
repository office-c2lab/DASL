import { Navigate, useLocation, useParams } from 'react-router-dom';
import {
  getProfessorMissionAssignmentPath,
  professorMissionListPath,
  getMissionListNavigationState,
} from './professorMissionNavigation';

export default function LegacyMissionAssignmentRedirect() {
  const { missionId } = useParams();
  const location = useLocation();
  return (
    <Navigate
      to={missionId ? getProfessorMissionAssignmentPath(missionId) : professorMissionListPath}
      state={getMissionListNavigationState(location.state)}
      replace
    />
  );
}
