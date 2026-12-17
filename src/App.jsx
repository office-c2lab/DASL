import { RouterProvider } from 'react-router-dom';
import { router } from './routes/router';
import ToastNotifications from './layout/ToastNotifications';
import RestoreSystemGate from './layout/RestoreSystemGate';
import MockDataBootstrap from './layout/MockDataBootstrap';
import AuthSessionGate from './layout/AuthSessionGate';

export default function App() {
  return (
    <>
      <MockDataBootstrap>
        <AuthSessionGate>
          <RestoreSystemGate>
            <RouterProvider router={router} />
          </RestoreSystemGate>
        </AuthSessionGate>
      </MockDataBootstrap>
      <ToastNotifications />
    </>
  );
}
