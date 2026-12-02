import { RouterProvider } from 'react-router-dom';
import { router } from './routes/router';
import ToastNotifications from './layout/ToastNotifications';
import RestoreSystemGate from './layout/RestoreSystemGate';

export default function App() {
  return (
    <>
      <RestoreSystemGate>
        <RouterProvider router={router} />
      </RestoreSystemGate>
      <ToastNotifications />
    </>
  );
}
