import StudentMissionVisualizationPage from '../pages/student/missions/visualization/StudentMissionVisualizationPage';
import StudentMissionSubmissionPage from '../pages/student/missions/submission/StudentMissionSubmissionPage';
import StudentMissionAnalysisPage from '../pages/student/missions/analysis/StudentMissionAnalysisPage';
import StudentMissionPreprocessingPage from '../pages/student/missions/preprocessing/StudentMissionPreprocessingPage';
import StudentMissionGovernancePage from '../pages/student/missions/governance/StudentMissionGovernancePage';
import { Navigate } from 'react-router-dom';
import AuthLayout from '../layout/AuthLayout';
import MainLayout from '../layout/MainLayout';
import ColorPage from '../pages/color/ColorPage';
import AdminLoginPage from '../pages/login/admin/AdminLoginPage';
import ProfessorLoginPage from '../pages/login/professor/ProfessorLoginPage';
import StudentLoginPage from '../pages/login/student/StudentLoginPage';
import NotFoundPage from '../pages/not-found/NotFoundPage';
import WorkspacePage from '../pages/workspace/WorkspacePage';
import ProfilePage from '../pages/profile/ProfilePage';
import StudentManagementPage from '../pages/admin/users/student/StudentManagementPage';
import ProfessorManagementPage from '../pages/admin/users/professor/ProfessorManagementPage';
import DatasetRegistrationPage from '../pages/admin/datasets/DatasetRegistrationPage';
import DatasetEditPage from '../pages/admin/datasets/DatasetEditPage';
import ProfessorDatasetManagementPage from '../pages/professor/datasets/ProfessorDatasetManagementPage';
import ProfessorDatasetDetailPage from '../pages/professor/datasets/ProfessorDatasetDetailPage';
import MissionManagementPage from '../pages/professor/missions/MissionManagementPage';
import MissionRegistrationPage from '../pages/professor/missions/MissionRegistrationPage';
import MissionDetailPage from '../pages/professor/missions/MissionDetailPage';
import MissionEditPage from '../pages/professor/missions/MissionEditPage';
import LegacyMissionAssignmentRedirect from './LegacyMissionAssignmentRedirect';
import PracticeProgressPage from '../pages/professor/students/progress/PracticeProgressPage';
import PracticeSubmissionDetailPage from '../pages/professor/students/progress/PracticeSubmissionDetailPage';
import PracticeMissionSubmissionsPage from '../pages/professor/students/progress/PracticeMissionSubmissionsPage';
import SystemLogPage from '../pages/admin/system/system-logs/SystemLogPage';
import BackupManagementPage from '../pages/admin/system/backup/BackupManagementPage';
import StudentMissionsPage from '../pages/student/missions/list/StudentMissionsPage';
import StudentResultsPage from '../pages/student/results/StudentResultsPage';
import StudentResultRoundsPage from '../pages/student/results/StudentResultRoundsPage';
import StudentResultDetailPage from '../pages/student/results/StudentResultDetailPage';
import StudentMissionOverviewPage from '../pages/student/missions/overview/StudentMissionOverviewPage';
import StudentMissionRoundRedirect from '../pages/student/missions/rounds/StudentMissionRoundRedirect';
import StudentMissionDatasetPage from '../pages/student/missions/dataset/StudentMissionDatasetPage';
import StudentMissionProfilingPage from '../pages/student/missions/profiling/StudentMissionProfilingPage';
import RequireLogin from './RequireLogin';
import RequireRole from './RequireRole';
import RoleHomeRedirect from './RoleHomeRedirect';
import { getRoleHomePath, rolePages } from './navigation';
import DatasetListRedirect from './DatasetListRedirect';
import {
  professorPracticeListPath,
  professorPracticeResultsPath,
} from './professorPracticeNavigation';

const managementPages = {
  '/student/missions': <StudentMissionsPage />,
  '/student/results': <StudentResultsPage />,
  '/admin/users/students': <StudentManagementPage />,
  '/professor/users/students': <StudentManagementPage />,
  '/admin/users/professors': <ProfessorManagementPage />,
  '/professor/missions': <MissionManagementPage key="management" />,
  '/professor/students/progress': <PracticeProgressPage />,
  '/admin/system/logs': <SystemLogPage />,
  '/admin/system/backup': <BackupManagementPage />,
};

function createRoleRoutes(role, LoginPage) {
  return {
    path: role,
    children: [
      {
        element: <AuthLayout />,
        children: [{ path: 'login', element: <LoginPage /> }],
      },
      {
        element: (
          <RequireLogin role={role}>
            <RequireRole role={role}>
              <MainLayout />
            </RequireRole>
          </RequireLogin>
        ),
        children: [
          { index: true, element: <Navigate to={getRoleHomePath(role)} replace /> },
          {
            path: 'home',
            element: <Navigate to={getRoleHomePath(role)} replace />,
          },
          { path: 'profile', element: <ProfilePage /> },
          ...(role === 'admin'
            ? [{ path: 'datasets/*', element: <Navigate to={getRoleHomePath(role)} replace /> }]
            : []),
          ...(role === 'student'
            ? [
                {
                  path: 'feedback',
                  element: <Navigate to="/student/results?status=reviewed" replace />,
                },
                { path: 'results/:missionId', element: <StudentResultRoundsPage /> },
                {
                  path: 'results/:missionId/rounds/:roundNumber',
                  element: <StudentResultDetailPage />,
                },
                { path: 'missions/:missionId/overview', element: <StudentMissionOverviewPage /> },
                { path: 'missions/:missionId/rounds', element: <StudentMissionRoundRedirect /> },
                {
                  path: 'missions/:missionId/rounds/:roundNumber',
                  element: <StudentMissionRoundRedirect />,
                },
                { path: 'missions/:missionId/dataset', element: <StudentMissionDatasetPage /> },
                { path: 'missions/:missionId/profiling', element: <StudentMissionProfilingPage /> },
                {
                  path: 'missions/:missionId/governance',
                  element: <StudentMissionGovernancePage />,
                },
                {
                  path: 'missions/:missionId/preprocessing',
                  element: <StudentMissionPreprocessingPage />,
                },
                { path: 'missions/:missionId/analysis', element: <StudentMissionAnalysisPage /> },
                {
                  path: 'missions/:missionId/visualization',
                  element: <StudentMissionVisualizationPage />,
                },
                {
                  path: 'missions/:missionId/submission',
                  element: <StudentMissionSubmissionPage />,
                },
                ...[
                  'overview',
                  'dataset',
                  'profiling',
                  'governance',
                  'preprocessing',
                  'analysis',
                  'visualization',
                  'submission',
                ].map(step => ({
                  path: `missions/${step}`,
                  element: <Navigate to="/student/missions" replace />,
                })),
              ]
            : []),
          ...(role === 'professor'
            ? [
                { path: 'missions/datasets', element: <ProfessorDatasetManagementPage /> },
                { path: 'missions/datasets/new', element: <DatasetRegistrationPage /> },
                { path: 'missions/datasets/:datasetId/edit', element: <DatasetEditPage /> },
                { path: 'missions/datasets/:datasetId', element: <ProfessorDatasetDetailPage /> },
                { path: 'datasets/*', element: <DatasetListRedirect role={role} /> },
                ...(role === 'professor'
                  ? [
                      {
                        path: 'students/progress/missions/:missionId',
                        element: <PracticeMissionSubmissionsPage />,
                      },
                      {
                        path: 'students/progress/:studentId/:missionId',
                        element: <PracticeSubmissionDetailPage />,
                      },
                      {
                        path: 'feedback',
                        element: <Navigate to={professorPracticeListPath} replace />,
                      },
                      {
                        path: 'results',
                        element: <Navigate to={professorPracticeResultsPath} replace />,
                      },
                      {
                        path: 'students',
                        element: <Navigate to="/professor/users/students" replace />,
                      },
                      {
                        path: 'students/assigned',
                        element: <Navigate to="/professor/users/students" replace />,
                      },
                      {
                        path: 'students/assignments',
                        element: <LegacyMissionAssignmentRedirect />,
                      },
                      {
                        path: 'students/assignments/:missionId',
                        element: <LegacyMissionAssignmentRedirect />,
                      },
                      {
                        path: 'missions/:missionId/assignments',
                        element: <LegacyMissionAssignmentRedirect />,
                      },
                      {
                        path: 'missions/new',
                        element: <MissionRegistrationPage />,
                      },
                      {
                        path: 'missions/:missionId',
                        element: <MissionDetailPage />,
                      },
                      {
                        path: 'missions/:missionId/edit',
                        element: <MissionEditPage />,
                      },
                    ]
                  : []),
              ]
            : []),
          ...rolePages
            .filter(page => page.role === role)
            .map(page => ({
              path: page.to.slice(`/${role}/`.length),
              element: managementPages[page.to] ?? <WorkspacePage title={page.label} />,
            })),
        ],
      },
    ],
  };
}

export const routes = [
  { path: '/', element: <RoleHomeRedirect /> },
  createRoleRoutes('admin', AdminLoginPage),
  createRoleRoutes('professor', ProfessorLoginPage),
  createRoleRoutes('student', StudentLoginPage),
  {
    element: (
      <RequireLogin>
        <MainLayout />
      </RequireLogin>
    ),
    children: [{ path: '/color', element: <ColorPage /> }],
  },
  // Preserve existing bookmarks with redirects to the new role-first URLs.
  { path: '/login', element: <Navigate to="/student/login" replace /> },
  ...['admin', 'professor', 'student'].map(role => ({
    path: `/login/${role}`,
    element: <Navigate to={`/${role}/login`} replace />,
  })),
  { path: '*', element: <NotFoundPage /> },
];
