import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

export default function RequireLogin({ role, children }) {
  const isLoggedIn = useAuthStore(state => state.isLoggedIn);
  const currentRole = useAuthStore(state => state.role);
  return isLoggedIn ? children : <Navigate to={`/${role ?? currentRole}/login`} replace />;
}
