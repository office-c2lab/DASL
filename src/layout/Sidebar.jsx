import { ChevronLeft, ChevronRight, House, LogIn, Palette, UserRound } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import './Sidebar.css';

const menuGroups = [
  { label: '주 메뉴', items: [{ to: '/', label: '홈', icon: House }] },
  { label: '플랫폼 안내', items: [{ to: '/color', label: '브랜드 가이드', icon: Palette }] },
];

export default function Sidebar({ collapsed, onToggle }) {
  return (
    <aside className={`dasl-sidebar${collapsed ? ' is-collapsed' : ''}`} aria-label="사이드바">
      <header className="relative mb-2 flex h-16 shrink-0 items-center border-b border-border px-4">
        <Link to="/" aria-label="DASL 홈" className="sidebar-logo flex items-center rounded-lg">
          <img src="/logo.png" alt="DASL" className="sidebar-wordmark h-auto w-40" />
          <img
            src="/simbol.png"
            alt="DASL"
            className="sidebar-symbol hidden size-8 object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          aria-expanded={!collapsed}
          aria-controls="sidebar-navigation"
          className="sidebar-toggle absolute top-1/2 -right-3 z-10 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-muted hover:bg-soft-blue hover:text-primary"
        >
          {collapsed ? (
            <ChevronRight size={16} aria-hidden="true" />
          ) : (
            <ChevronLeft size={16} aria-hidden="true" />
          )}
        </button>
      </header>

      <div className="sidebar-body flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pb-6">
        <div id="sidebar-navigation" className="flex flex-col gap-6">
          {menuGroups.map(group => (
            <nav
              key={group.label}
              aria-label={group.label}
              className="sidebar-nav flex flex-col gap-1 px-4"
            >
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={label}
                  aria-label={label}
                  className={({ isActive }) =>
                    `sidebar-item flex h-11 shrink-0 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
                  }
                >
                  <Icon size={20} className="shrink-0" aria-hidden="true" />
                  <span className="sidebar-label whitespace-nowrap">{label}</span>
                </NavLink>
              ))}
            </nav>
          ))}
        </div>
      </div>

      <footer className="sidebar-footer flex shrink-0 items-center gap-3 border-t border-border px-4 py-6">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft-blue text-primary"
          title="미리보기 계정"
        >
          <UserRound size={20} aria-hidden="true" />
        </div>
        <div className="sidebar-label min-w-0 flex-1">
          <p className="text-xs leading-5 text-muted">환영합니다</p>
          <p className="text-sm font-medium leading-5 text-text">미리보기 계정</p>
        </div>
        <Link
          to="/login"
          aria-label="로그인 페이지로 이동"
          title="로그인 페이지로 이동"
          className="sidebar-account-link flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-soft-blue hover:text-primary"
        >
          <LogIn size={18} aria-hidden="true" />
        </Link>
      </footer>
    </aside>
  );
}
