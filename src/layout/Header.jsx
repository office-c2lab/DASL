import { useLocation } from 'react-router-dom';

const pageTitles = {
  '/': '홈',
  '/color': '브랜드 가이드',
};

export default function Header() {
  const { pathname } = useLocation();

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-8">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text">{pageTitles[pathname] ?? 'DASL'}</p>
        <p className="mt-0.5 hidden text-xs text-muted sm:block">데이터 보안활용 분석·실습플랫폼</p>
      </div>
      <span className="hidden shrink-0 text-xs text-muted md:block">미리보기 계정</span>
    </header>
  );
}
