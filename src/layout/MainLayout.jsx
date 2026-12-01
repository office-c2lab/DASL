import { NavLink, Outlet } from 'react-router-dom';

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <NavLink to="/" aria-label="DASL 홈" className="shrink-0 rounded-lg">
            <img src="/logo.png" alt="DASL" className="h-auto w-36 sm:w-44" />
          </NavLink>
          <nav aria-label="주 메뉴">
            <NavLink
              to="/color"
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-semibold ${isActive ? 'bg-soft-blue text-primary' : 'text-muted'}`
              }
            >
              브랜드 가이드
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <Outlet />
      </main>
    </div>
  );
}
