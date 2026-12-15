import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import StudentPracticeResume from './StudentPracticeResume';
import { isWideMissionPage, isProfessorSubmissionPage } from '../routes/pageLayout';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const wide = isWideMissionPage(pathname);
  const compactBottom = isProfessorSubmissionPage(pathname);

  return (
    <div
      className={`dasl-layout flex min-h-dvh items-start bg-background${collapsed ? ' is-collapsed' : ''}`}
    >
      <StudentPracticeResume />
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} />
      <div className="dasl-main-content min-w-0 flex-1">
        <main
          id="main-content"
          className={`mx-auto w-full px-4 pt-6 sm:px-12 sm:pt-10 ${compactBottom ? 'pb-4' : 'pb-6 sm:pb-10'} ${wide ? 'max-w-none' : 'max-w-6xl'}`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
