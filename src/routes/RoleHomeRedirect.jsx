import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

export default function RoleHomeRedirect() {
  const isLoggedIn = useAuthStore(state => state.isLoggedIn);
  const role = useAuthStore(state => state.role);
  return <Navigate to={`/${role}/${isLoggedIn ? 'home' : 'login'}`} replace />;
}
