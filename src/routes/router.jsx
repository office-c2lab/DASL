import { createBrowserRouter, Link } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import ColorPage from '../pages/ColorPage';

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      {
        path: '/',
        element: (
          <div className="flex min-h-96 flex-col items-center justify-center gap-4 text-center">
            <h1 className="text-4xl font-bold text-primary">DASL</h1>
            <p className="text-muted">데이터 보안활용 분석·실습플랫폼</p>
            <Link to="/color" className="mt-4 font-semibold">
              컬러 가이드 보기 →
            </Link>
          </div>
        ),
      },
      { path: '/color', element: <ColorPage /> },
      {
        path: '*',
        element: (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다.</h1>
            <Link to="/">홈으로 이동 →</Link>
          </div>
        ),
      },
    ],
  },
]);
