import { RouterProvider } from 'react-router-dom';
import { router } from './routes/router';
import ToastNotifications from './layout/ToastNotifications';
import RestoreSystemGate from './layout/RestoreSystemGate';
import MockDataBootstrap from './layout/MockDataBootstrap';

export default function App() {
  return (
    <>
      <MockDataBootstrap>
        <RestoreSystemGate>
          <RouterProvider router={router} />
        </RestoreSystemGate>
      </MockDataBootstrap>
      <ToastNotifications />
    </>
  );
}
