import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

export default function RequireLogin({ children }) {
  const isLoggedIn = useAuthStore(state => state.isLoggedIn);
  return isLoggedIn ? children : <Navigate to="/login" replace />;
}
