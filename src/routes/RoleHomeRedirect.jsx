import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { getRoleHomePath } from './navigation';

export default function RoleHomeRedirect() {
  const isLoggedIn = useAuthStore(state => state.isLoggedIn);
  const role = useAuthStore(state => state.role);
  return <Navigate to={isLoggedIn ? getRoleHomePath(role) : `/${role}/login`} replace />;
}
