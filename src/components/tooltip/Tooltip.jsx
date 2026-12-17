import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getTooltipPosition, tooltipSurfaceClass } from './tooltipStyles';

export default function Tooltip({
  as: Element = 'span',
  content,
  children,
  ref,
  openOnClick = false,
  placement = 'top',
  collapsedOnly = false,
  ...props
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [portalTarget, setPortalTarget] = useState(null);
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const closeTimer = useRef(null);
  const hovered = useRef(false);
  const focused = useRef(false);
  const enabled = content !== undefined && content !== null && content !== '' && content !== false;
  const visible = open && enabled;

  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useLayoutEffect(() => {
    if (!visible) return;
    function positionTooltip() {
      if (!triggerRef.current || !tooltipRef.current) return;
      const anchor = triggerRef.current.getBoundingClientRect();
      if (
        !anchor.width ||
        !anchor.height ||
        anchor.bottom < 0 ||
        anchor.top > window.innerHeight ||
        anchor.right < 0 ||
        anchor.left > document.documentElement.clientWidth
      ) {
        setOpen(false);
        return;
      }
      const next = getTooltipPosition(
        anchor,
        tooltipRef.current.getBoundingClientRect(),
        { width: document.documentElement.clientWidth, height: window.innerHeight },
        placement
      );
      setPosition(previous =>
        previous?.left === next.left &&
        previous?.top === next.top &&
        previous?.maxWidth === next.maxWidth
          ? previous
          : next
      );
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      clearTimeout(closeTimer.current);
      setOpen(false);
    }
    function dismissOther(event) {
      if (event.detail !== id) setOpen(false);
    }
    positionTooltip();
    const observer = new ResizeObserver(positionTooltip);
    observer.observe(triggerRef.current);
    observer.observe(tooltipRef.current);
    window.addEventListener('resize', positionTooltip);
    document.addEventListener('scroll', positionTooltip, true);
    document.addEventListener('keydown', escape, true);
    document.addEventListener('dasl:tooltip-open', dismissOther);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', positionTooltip);
      document.removeEventListener('scroll', positionTooltip, true);
      document.removeEventListener('keydown', escape, true);
      document.removeEventListener('dasl:tooltip-open', dismissOther);
    };
  }, [visible, content, placement, id, props.disabled]);

  function show() {
    if (!enabled) return;
    if (collapsedOnly) {
      const sidebar = triggerRef.current?.closest('.dasl-sidebar');
      if (
        !sidebar ||
        (!sidebar.classList.contains('is-collapsed') &&
          !window.matchMedia('(max-width: 639px)').matches)
      )
        return;
    }
    clearTimeout(closeTimer.current);
    document.dispatchEvent(new CustomEvent('dasl:tooltip-open', { detail: id }));
    setPortalTarget(triggerRef.current?.closest('dialog[open]') ?? document.body);
    if (!open) setPosition(null);
    setOpen(true);
  }
  function scheduleClose() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      if (!hovered.current && !focused.current) setOpen(false);
    }, 120);
  }
  const events = {
    onMouseEnter: event => {
      props.onMouseEnter?.(event);
      hovered.current = true;
      show();
    },
    onMouseLeave: event => {
      props.onMouseLeave?.(event);
      hovered.current = false;
      scheduleClose();
    },
    onFocus: event => {
      props.onFocus?.(event);
      focused.current = true;
      show();
    },
    onBlur: event => {
      props.onBlur?.(event);
      if (event.currentTarget.contains(event.relatedTarget)) return;
      focused.current = false;
      scheduleClose();
    },
  };
  const describedBy =
    [props['aria-describedby'], visible ? id : null].filter(Boolean).join(' ') || undefined;
  function setTrigger(node) {
    triggerRef.current = node;
    if (typeof ref === 'function') return ref(node);
    if (ref) ref.current = node;
  }
  const trigger =
    props.disabled && enabled ? (
      <span
        ref={triggerRef}
        tabIndex={0}
        role="group"
        aria-label={props['aria-label']}
        aria-describedby={describedBy}
        className={`inline-flex min-w-0 max-w-full ${props.className?.includes('w-full') ? 'w-full' : ''}`}
        {...events}
      >
        <Element {...props} ref={ref} aria-describedby={describedBy}>
          {children}
        </Element>
      </span>
    ) : (
      <Element
        {...props}
        ref={setTrigger}
        {...events}
        aria-describedby={describedBy}
        tabIndex={
          props.tabIndex ?? (enabled && ['span', 'p', 'td', 'th'].includes(Element) ? 0 : undefined)
        }
        onClick={event => {
          props.onClick?.(event);
          if (openOnClick && !event.defaultPrevented) show();
          else setOpen(false);
        }}
      >
        {children}
      </Element>
    );
  return (
    <>
      {trigger}
      {visible &&
        portalTarget &&
        createPortal(
          <span
            id={id}
            ref={tooltipRef}
            role="tooltip"
            className={`fixed z-[100] ${tooltipSurfaceClass}`}
            style={{
              left: position?.left ?? 0,
              top: position?.top ?? 0,
              maxWidth: position?.maxWidth ?? 'min(320px, calc(100vw - 16px))',
              maxHeight: 'calc(100vh - 16px)',
              overflowY: 'auto',
              visibility: position ? 'visible' : 'hidden',
            }}
            onMouseEnter={() => {
              hovered.current = true;
              show();
            }}
            onMouseLeave={() => {
              hovered.current = false;
              scheduleClose();
            }}
          >
            {content}
          </span>,
          portalTarget
        )}
    </>
  );
}
