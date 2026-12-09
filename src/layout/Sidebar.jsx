import { ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { Link, useMatch } from 'react-router-dom';
import { roleLabels, useAuthStore } from '../stores/useAuthStore';
import { getRoleHomePath, roleNavigation } from '../routes/navigation';
import SidebarMenu from './SidebarMenu';
import StudentMissionSidebar from './StudentMissionSidebar';
import { studentMissions } from '../pages/student/missions/shared/studentMissionData';
import AccountMenu from './AccountMenu';
import './Sidebar.css';

export default function Sidebar({ collapsed, onToggle }) {
  const role = useAuthStore(state => state.role);
  const name = useAuthStore(state => state.name);
  const roleLabel = roleLabels[role];
  const missionMatch = useMatch('/student/missions/:missionId/*');
  const currentMission =
    role === 'student'
      ? studentMissions.find(mission => mission.id === missionMatch?.params.missionId)
      : null;
  return (
    <aside className={`dasl-sidebar${collapsed ? ' is-collapsed' : ''}`} aria-label="사이드바">
      <header className="relative mb-2 flex h-16 shrink-0 items-center border-b border-border px-4">
        <Link
          to={getRoleHomePath(role)}
          aria-label="DASL 홈"
          className="sidebar-logo flex items-center rounded-lg"
        >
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
          {currentMission ? (
            <StudentMissionSidebar mission={currentMission} />
          ) : (
            <SidebarMenu
              key={role}
              items={roleNavigation[role]}
              label={`${roleLabel} 메뉴`}
              collapsed={collapsed}
            />
          )}
        </div>
      </div>

      <footer className="sidebar-footer flex shrink-0 items-center gap-3 border-t border-border px-4 py-3">
        <div
          className="sidebar-profile-avatar flex size-10 shrink-0 items-center justify-center rounded-full bg-soft-blue text-primary"
          title={`${roleLabel} · ${name}`}
          role="img"
          aria-label={`${roleLabel} · ${name}`}
        >
          <UserRound size={20} aria-hidden="true" />
        </div>
        <div className="sidebar-label min-w-0 flex-1">
          <p className="text-xs leading-5 text-muted">{roleLabel}</p>
          <p className="truncate text-sm font-medium leading-5 text-text" title={name}>
            {name}
          </p>
        </div>
        <AccountMenu key={`${role}-${collapsed}`} />
      </footer>
    </aside>
  );
}
