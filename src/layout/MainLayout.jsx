import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-dvh items-start bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} />
      <div className="min-w-0 flex-1">
        <Header />
        <main id="main-content" className="mx-auto max-w-6xl px-4 py-6 sm:px-12 sm:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
