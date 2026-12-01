import { createBrowserRouter, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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
            <Link to="/color" className="mt-4 inline-flex items-center gap-2 font-semibold">
              컬러 가이드 보기 <ArrowRight size={16} aria-hidden="true" />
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
            <Link to="/" className="inline-flex items-center gap-2">
              홈으로 이동 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ),
      },
    ],
  },
]);
