import { useLocation } from 'react-router-dom';
import { rolePages } from '../routes/navigation';

const pageTitles = {
  '/admin/home': '홈 대시보드',
  '/professor/home': '홈 대시보드',
  '/student/home': '홈 대시보드',
  '/admin/profile': '내 정보',
  '/professor/profile': '내 정보',
  '/student/profile': '내 정보',
  '/color': '브랜드 가이드',
};

export default function Header() {
  const { pathname } = useLocation();
  const title =
    pageTitles[pathname] ??
    rolePages.find(page => page.to === pathname)?.label ??
    (/^\/student\/missions\/[^/]+\/overview\/?$/.test(pathname) ? '미션 개요' : null) ??
    (/^\/(admin|professor)\/datasets\//.test(pathname) ? '데이터셋 상세' : 'DASL');

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <p className="shrink-0 text-sm font-semibold text-text">{title}</p>
        <p className="hidden truncate text-xs text-muted sm:block">
          데이터 보안활용 분석·실습플랫폼
        </p>
      </div>
    </header>
  );
}
