import Tooltip from '../components/tooltip/Tooltip';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

function subscribeMobile(callback) {
  const media = window.matchMedia('(max-width: 639px)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function MenuLink({ item, child = false, flyout = false, onClick }) {
  const Icon = item.icon;
  return (
    <Tooltip
      as={NavLink}
      to={item.to}
      end={item.end ?? true}
      content={item.label}
      collapsedOnly
      placement="right"
      aria-label={item.label}
      onClick={onClick}
      className={({ isActive }) =>
        `${flyout ? 'sidebar-flyout-link' : 'sidebar-item'} flex ${child ? 'mx-2 min-h-9' : 'h-11'} shrink-0 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors ${isActive ? 'bg-soft-blue text-primary hover:text-primary' : 'text-muted hover:bg-background hover:text-text'}`
      }
    >
      {Icon && <Icon size={20} className="shrink-0" aria-hidden="true" />}
      <span className={flyout ? 'whitespace-nowrap' : 'sidebar-label whitespace-nowrap'}>
        {item.label}
      </span>
    </Tooltip>
  );
}

function FlyoutMenu({ item, active }) {
  const { pathname } = useLocation();
  const [popup, setPopup] = useState(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const popupId = useId();
  const open = popup?.pathname === pathname;
  const Icon = item.icon;

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (
        !popupRef.current?.contains(event.target) &&
        !triggerRef.current?.contains(event.target)
      ) {
        setPopup(null);
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPopup(null);
        triggerRef.current?.focus();
      }
    }
    function onScroll(event) {
      if (!popupRef.current?.contains(event.target)) setPopup(null);
    }
    function onResize() {
      setPopup(null);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    popupRef.current?.querySelector('a[aria-current="page"], a')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  function togglePopup() {
    if (open) {
      setPopup(null);
      return;
    }
    const rect = triggerRef.current.getBoundingClientRect();
    const sidebarRect = triggerRef.current.closest('.dasl-sidebar')?.getBoundingClientRect();
    const left = (sidebarRect?.right ?? rect.right) + 12;
    const height = Math.min(52 + item.children.length * 40, window.innerHeight - 16);
    setPopup({
      pathname,
      left,
      top: Math.max(8, Math.min(rect.top, window.innerHeight - height - 8)),
      width: Math.min(240, window.innerWidth - left - 8),
      maxHeight: window.innerHeight - 16,
    });
  }

  return (
    <>
      <Tooltip
        as="button"
        ref={triggerRef}
        type="button"
        onClick={togglePopup}
        content={item.label}
        placement="right"
        aria-label={item.label}
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        className={`sidebar-item flex h-11 w-full cursor-pointer items-center justify-center rounded-full px-3 hover:bg-soft-blue ${active || open ? 'bg-soft-blue text-primary' : 'text-muted'}`}
      >
        <Icon size={20} aria-hidden="true" />
      </Tooltip>
      {open &&
        createPortal(
          <div
            id={popupId}
            ref={popupRef}
            role="region"
            aria-label={item.label}
            style={{
              position: 'fixed',
              top: popup.top,
              left: popup.left,
              width: popup.width,
              maxHeight: popup.maxHeight,
            }}
            className="sidebar-flyout z-50 overflow-y-auto rounded-xl border border-border bg-surface p-2"
          >
            <p className="mb-2 border-b border-border px-4 py-2 text-sm font-semibold text-text">
              {item.label}
            </p>
            <div className="flex flex-col gap-1">
              {item.children.map(child => (
                <MenuLink
                  key={child.to}
                  item={child}
                  child
                  flyout
                  onClick={() => {
                    setPopup(null);
                    triggerRef.current?.focus();
                  }}
                />
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export default function SidebarMenu({ items, label, collapsed = false }) {
  const { pathname } = useLocation();
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia('(max-width: 639px)').matches,
    () => false
  );
  const narrow = collapsed || mobile;
  return (
    <nav aria-label={label} className="sidebar-nav flex flex-col gap-1 px-4">
      {items.map(item => {
        if (!item.children) return <MenuLink key={item.to} item={item} />;
        const active = item.children.some(
          child =>
            child.to === pathname || (child.end === false && pathname.startsWith(`${child.to}/`))
        );
        if (narrow) return <FlyoutMenu key={`${item.label}-flyout`} item={item} active={active} />;
        const Icon = item.icon;
        return (
          <details key={item.label} open className="group">
            <summary
              aria-label={item.label}
              className={`sidebar-item flex h-11 cursor-pointer list-none items-center gap-3 rounded-full px-4 text-sm font-medium hover:bg-background ${active ? 'text-primary' : 'text-muted'} [&::-webkit-details-marker]:hidden`}
            >
              <Icon size={20} className="shrink-0" aria-hidden="true" />
              <span className="sidebar-label flex-1 whitespace-nowrap">{item.label}</span>
              <ChevronDown
                size={14}
                className="sidebar-label -rotate-90 transition-transform group-open:rotate-0"
                aria-hidden="true"
              />
            </summary>
            <div className="sidebar-submenu my-1 ml-6 flex flex-col gap-1 border-l border-border pl-1">
              {item.children.map(child => (
                <MenuLink key={child.to} item={child} child />
              ))}
            </div>
          </details>
        );
      })}
    </nav>
  );
}
