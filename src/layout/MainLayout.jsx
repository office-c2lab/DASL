import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import StudentMissionToolsWorkspace from './StudentMissionToolsWorkspace';
import StudentPracticeResume from './StudentPracticeResume';
import { getPageWidthClass, isProfessorSubmissionPage } from '../routes/pageLayout';
import StudentPracticeViewProvider from './StudentPracticeViewProvider';
import StudentPracticeRoundWorkspace from './StudentPracticeRoundWorkspace';
import StudentMissionApiProvider from './StudentMissionApiProvider';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const widthClass = getPageWidthClass(pathname);
  const compactBottom = isProfessorSubmissionPage(pathname);

  return (
    <StudentPracticeViewProvider>
      <StudentMissionApiProvider>
        <div
          className={`dasl-layout flex min-h-dvh items-start bg-background${collapsed ? ' is-collapsed' : ''}`}
        >
          <StudentPracticeResume />
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} />
          <div className="dasl-main-content min-w-0 flex-1">
            <main
              id="main-content"
              className={`mx-auto w-full px-4 pt-6 sm:px-12 sm:pt-10 ${compactBottom ? 'pb-4' : 'pb-6 sm:pb-10'} ${widthClass}`}
            >
              <StudentMissionToolsWorkspace>
                <StudentPracticeRoundWorkspace />
              </StudentMissionToolsWorkspace>
            </main>
          </div>
        </div>
      </StudentMissionApiProvider>
    </StudentPracticeViewProvider>
  );
}
