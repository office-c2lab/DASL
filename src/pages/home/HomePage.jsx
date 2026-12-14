import WorkspacePage from '../workspace/WorkspacePage';
import { useAuthStore } from '../../stores/useAuthStore';
import AdminDashboardPage from '../admin/home/AdminDashboardPage';
import ProfessorDashboardPage from '../professor/home/ProfessorDashboardPage';

export default function HomePage() {
  const role = useAuthStore(state => state.role);
  if (role === 'admin') return <AdminDashboardPage />;
  if (role === 'professor') return <ProfessorDashboardPage />;
  return <WorkspacePage title="홈 대시보드" />;
}
