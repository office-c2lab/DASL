import { useLocation } from 'react-router-dom';
import { isWideMissionPage } from '../routes/pageLayout';

export default function PageActionBar({
  children,
  label = '페이지 작업',
  reserveClassName = 'h-16',
  fullWidth = false,
}) {
  const { pathname } = useLocation();
  const wide = fullWidth || isWideMissionPage(pathname);
  return (
    <div className={reserveClassName}>
      <footer
        aria-label={label}
        className="dasl-page-action-bar fixed right-[var(--modal-scrollbar-width,0px)] bottom-0 left-(--dasl-sidebar-width) z-20 border-t border-border bg-surface"
      >
        <div
          className={`mx-auto flex w-full items-center justify-between gap-2 px-4 py-3 sm:px-12 ${wide ? 'max-w-none' : 'max-w-6xl'}`}
        >
          {children}
        </div>
      </footer>
    </div>
  );
}
