import { useLocation } from 'react-router-dom';
import { rolePages } from '../routes/navigation';

const pageTitles = {
  '/admin/home': '홈',
  '/professor/home': '홈',
  '/student/home': '홈',
  '/admin/profile': '내 정보',
  '/professor/profile': '내 정보',
  '/student/profile': '내 정보',
  '/color': '브랜드 가이드',
};

export default function Header() {
  const { pathname } = useLocation();
  const title =
    pageTitles[pathname] ?? rolePages.find(page => page.to === pathname)?.label ?? 'DASL';

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-8">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text">{title}</p>
        <p className="mt-0.5 hidden text-xs text-muted sm:block">데이터 보안활용 분석·실습플랫폼</p>
      </div>
    </header>
  );
}
