import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { getRoleHomePath } from './navigation';

export default function RequireRole({ role, children }) {
  const currentRole = useAuthStore(state => state.role);
  return currentRole === role ? children : <Navigate to={getRoleHomePath(currentRole)} replace />;
}
