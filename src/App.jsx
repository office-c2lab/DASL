import { RouterProvider } from 'react-router-dom';
import { router } from './routes/router';
import ToastNotifications from './layout/ToastNotifications';

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ToastNotifications />
    </>
  );
}
