import { Navigate, Outlet } from 'react-router-dom';
import { useStudentPracticeView } from '../stores/studentPracticeViewContext';
import { getStudentResultDetailPath } from '../routes/studentResultNavigation';

export default function StudentPracticeRoundWorkspace() {
  const view = useStudentPracticeView();
  if (view)
    return (
      <Navigate to={getStudentResultDetailPath(view.missionId, view.archive.number)} replace />
    );
  return <Outlet key="current" />;
}
