import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

export default function RequireRole({ role, children }) {
  const currentRole = useAuthStore(state => state.role);
  return currentRole === role ? children : <Navigate to={`/${currentRole}/home`} replace />;
}
