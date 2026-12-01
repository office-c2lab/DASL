import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import ColorPage from '../pages/color/ColorPage';
import AuthLayout from '../layout/AuthLayout';
import AdminLoginPage from '../pages/login/admin/AdminLoginPage';
import ProfessorLoginPage from '../pages/login/professor/ProfessorLoginPage';
import StudentLoginPage from '../pages/login/student/StudentLoginPage';
import RequireLogin from './RequireLogin';
import HomePage from '../pages/home/HomePage';
import NotFoundPage from '../pages/not-found/NotFoundPage';

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <Navigate to="/login/student" replace /> },
      { path: '/login/admin', element: <AdminLoginPage /> },
      { path: '/login/professor', element: <ProfessorLoginPage /> },
      { path: '/login/student', element: <StudentLoginPage /> },
    ],
  },
  {
    element: (
      <RequireLogin>
        <MainLayout />
      </RequireLogin>
    ),
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/color', element: <ColorPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
