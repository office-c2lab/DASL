import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MoreHorizontal,
  Trash2,
  Pencil,
  Eye,
  EyeOff,
  FileText,
  ChartNoAxesCombined,
} from 'lucide-react';
import { toast } from 'sonner';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import { useDeleteMission, useToggleMissionStatus } from '../../../hooks/useMissions';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import {
  getProfessorMissionPath,
  getProfessorMissionProgressPath,
  professorMissionListPath,
} from '../../../routes/professorMissionNavigation';

export default function MissionActionsMenu({ mission, listState, onOpen, navigationOnly = false }) {
  const navigate = useNavigate();
  const { mutateAsync: deleteMission, isPending: deletePending } = useDeleteMission();
  const { mutateAsync: toggleStatus, isPending: statusPending } = useToggleMissionStatus();
  const deletingRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const firstIndex = useRef(0);
  const id = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    menu.showPopover();
    function positionMenu() {
      const trigger = triggerRef.current.getBoundingClientRect();
      const bounds = menu.getBoundingClientRect();
      const top =
        trigger.bottom + 8 + bounds.height <= window.innerHeight - 8
          ? trigger.bottom + 8
          : Math.max(8, trigger.top - bounds.height - 8);
      menu.style.top = `${top}px`;
      menu.style.left = `${Math.max(8, Math.min(trigger.right - bounds.width, window.innerWidth - bounds.width - 8))}px`;
    }
    positionMenu();
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', positionMenu, true);
    return () => {
      window.removeEventListener('resize', positionMenu);
      window.removeEventListener('scroll', positionMenu, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
    items.at(firstIndex.current)?.focus();
    function dismiss(event) {
      if (!menuRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target))
        setOpen(false);
    }
    function escape(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  function moveFocus(event) {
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
    items[next]?.focus();
  }
  const itemClass =
    'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm text-text hover:bg-soft-blue hover:text-primary focus-visible:bg-soft-blue';
  return (
    <>
      <div className="relative shrink-0">
        <button
          ref={triggerRef}
          type="button"
          aria-label={`${mission.title} 더보기`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => {
            if (!open) onOpen?.();
            firstIndex.current = 0;
            setOpen(previous => !previous);
          }}
          onKeyDown={event => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (!open) onOpen?.();
              firstIndex.current = event.key === 'ArrowUp' ? -1 : 0;
              setOpen(true);
            }
          }}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <MoreHorizontal size={20} aria-hidden="true" />
        </button>
        {open && (
          <div
            ref={menuRef}
            id={id}
            popover="manual"
            role="menu"
            aria-label="미션 관리 메뉴"
            onKeyDown={moveFocus}
            className="fixed m-0 w-48 rounded-xl border border-border bg-surface p-2 text-text shadow-lg shadow-navy/10"
          >
            {navigationOnly ? (
              [
                { label: '상세', path: getProfessorMissionPath(mission.id), icon: FileText },
                {
                  label: '현황',
                  path: getProfessorMissionProgressPath(mission.id),
                  icon: ChartNoAxesCombined,
                },
              ].map(({ label, path, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  role="menuitem"
                  className={itemClass}
                  onClick={() => {
                    setOpen(false);
                    navigate(path, { state: listState });
                  }}
                >
                  <Icon size={16} className="shrink-0 text-muted" aria-hidden="true" />
                  {label}
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  role="menuitem"
                  className={itemClass}
                  onClick={() => {
                    setOpen(false);
                    navigate(`${getProfessorMissionPath(mission.id)}/edit`, { state: listState });
                  }}
                >
                  <Pencil size={16} className="shrink-0 text-muted" aria-hidden="true" />
                  미션 수정
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={itemClass}
                  disabled={statusPending}
                  onClick={async () => {
                    try {
                      const result = await toggleStatus(mission.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                      toast.success(
                        result.is_active ? '미션을 공개했습니다.' : '미션을 비공개로 변경했습니다.'
                      );
                    } catch (error) {
                      toast.error(getApiErrorMessage(error, '공개 상태를 변경할 수 없습니다.'));
                    }
                  }}
                >
                  {mission.visibility === 'public' ? (
                    <EyeOff size={16} className="shrink-0 text-muted" aria-hidden="true" />
                  ) : (
                    <Eye size={16} className="shrink-0 text-muted" aria-hidden="true" />
                  )}
                  {mission.visibility === 'public' ? '비공개로 전환' : '공개로 전환'}
                </button>
              </>
            )}
            <div role="separator" className="my-2 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm text-error hover:bg-error/10 focus-visible:bg-error/10"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
                setDeleting(true);
              }}
            >
              <Trash2 size={16} className="shrink-0" aria-hidden="true" />
              {navigationOnly ? '삭제' : '미션 삭제'}
            </button>
          </div>
        )}
      </div>
      {deleting && (
        <DeleteConfirmDialog
          name={mission.title}
          entityLabel="미션"
          pending={deletePending}
          onCancel={() => {
            if (!deletingRef.current) setDeleting(false);
          }}
          onConfirm={async () => {
            if (deletingRef.current) return;
            deletingRef.current = true;
            try {
              await deleteMission(mission.id);
              toast.success('미션이 삭제되었습니다.');
              navigate(professorMissionListPath, { replace: true, state: listState });
            } catch (error) {
              toast.error(getApiErrorMessage(error, '미션을 삭제할 수 없습니다.'));
            } finally {
              deletingRef.current = false;
            }
          }}
        />
      )}
    </>
  );
}
