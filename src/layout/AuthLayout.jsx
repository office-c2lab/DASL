import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-6 py-10">
      <div className="w-full max-w-sm">
        <header className="mb-9 text-center">
          <img src="/logo.png" alt="DASL" className="mx-auto h-auto w-56 max-w-full" />
          <p className="mt-2 text-base text-muted">데이터 보안활용 분석·실습플랫폼</p>
        </header>
        <Outlet />
        <footer className="mt-10 text-center text-sm leading-5 text-muted">
          <p className="font-medium text-deep-blue">데이터보안활용 혁신융합대학 사업단</p>
          <p className="mt-2">Copyright © {new Date().getFullYear()}. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
