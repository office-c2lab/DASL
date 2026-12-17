import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, MoreHorizontal, UserRound } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useLogout } from '../hooks/useAuthApi';
import { getApiErrorMessage } from '../api/getApiErrorMessage';
import { toast } from 'sonner';

export default function AccountMenu() {
  const role = useAuthStore(state => state.role);
  const { mutateAsync: logout, isPending: loggingOut } = useLogout();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [popup, setPopup] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();
  const open = popup?.pathname === pathname;

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!menuRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target))
        setPopup(null);
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPopup(null);
        buttonRef.current?.focus();
      }
    }
    function onResize() {
      setPopup(null);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    menuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setPopup(null);
      return;
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const sidebar = buttonRef.current.closest('.dasl-sidebar').getBoundingClientRect();
    const left = sidebar.right + 12;
    setPopup({
      pathname,
      left,
      top: Math.max(8, Math.min(rect.bottom - 104, window.innerHeight - 112)),
      width: Math.min(208, window.innerWidth - left - 8),
    });
  }

  function onMenuKeyDown(event) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  }

  const itemClass =
    'flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-soft-blue hover:text-primary';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label="계정 메뉴"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="sidebar-account-link flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-soft-blue hover:text-primary"
      >
        <MoreHorizontal size={20} className="sidebar-account-more" aria-hidden="true" />
        <UserRound size={20} className="sidebar-account-avatar" aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={id}
            role="menu"
            aria-label="계정 메뉴"
            onKeyDown={onMenuKeyDown}
            style={{ position: 'fixed', top: popup.top, left: popup.left, width: popup.width }}
            className="sidebar-flyout z-50 rounded-xl border border-border bg-surface p-2"
          >
            <Link
              to={`/${role}/profile`}
              role="menuitem"
              onClick={() => setPopup(null)}
              className={itemClass}
            >
              <UserRound size={18} aria-hidden="true" />내 정보
            </Link>
            <div role="separator" className="my-1 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              disabled={loggingOut}
              onClick={async () => {
                setPopup(null);
                try {
                  await logout();
                  navigate(`/${role}/login`, { replace: true });
                } catch (error) {
                  toast.error(
                    getApiErrorMessage(error, '로그아웃하지 못했습니다. 다시 시도해 주세요.')
                  );
                }
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              {loggingOut ? '로그아웃 중' : '로그아웃'}
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
