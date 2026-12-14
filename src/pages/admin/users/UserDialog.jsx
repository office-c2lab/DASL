import { v4 as uuidv4 } from "uuid";
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import StatusToggle from '../../../components/forms/StatusToggle';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { roleLabels } from '../../../stores/useAuthStore';
import { formatCreatedAt, isUsernameTaken } from './userList';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PasswordField from '../../../components/forms/PasswordField';
import PasswordResetDialog from './PasswordResetDialog';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';

const buttonClass =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue';

export default function UserDialog({
  userRole,
  users,
  user,
  onSave,
  onDelete,
  onResetPassword,
  onClose,
  professors = [],
  assignedProfessorIds = [],
  canEditProfessors = false,
}) {
  const isEditing = Boolean(user);
  const dialogRef = useRef(null);
  const [status, setStatus] = useState(user?.status === 'inactive' ? 'inactive' : 'active');
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [professorIds, setProfessorIds] = useState(assignedProfessorIds);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const fields = ['name', 'username'];
    const draft = Object.fromEntries(
      fields.map(field => [field, String(values.get(field)).trim()])
    );
    for (const field of ['name', 'username']) {
      if (!draft[field]) {
        form.elements.namedItem(field).setCustomValidity('내용을 입력해 주세요.');
        form.reportValidity();
        return;
      }
    }
    if (isUsernameTaken(users, draft.username, user?.id)) {
      form.elements.namedItem('username').setCustomValidity('이미 사용 중인 아이디입니다.');
      form.reportValidity();
      return;
    }
    if (!isEditing) {
      const confirmation = form.elements.namedItem('confirmPassword');
      confirmation.setCustomValidity('');
      if (values.get('password') !== values.get('confirmPassword')) {
        confirmation.setCustomValidity('비밀번호가 일치하지 않습니다.');
        confirmation.reportValidity();
        return;
      }
    }
    setSaving(true);
    try {
      await onSave(
        {
          ...user,
          ...draft,
          ...(userRole === 'student' && canEditProfessors ? { professorIds } : {}),
          id: user?.id ?? uuidv4(),
          role: userRole,
          status,
          createdAt: user?.createdAt ?? new Date().toISOString(),
        },
        isEditing ? undefined : String(values.get('password'))
      );
      toast.success(
        isEditing
          ? '사용자 정보가 저장되었습니다.'
          : `${roleLabels[userRole]} 등록이 완료되었습니다.`
      );
      onClose();
    } catch (error) {
      toast.error(error.message || '사용자를 저장할 수 없습니다.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        onCancel={event => {
          event.preventDefault();
          if (!saving) onClose();
        }}
        aria-labelledby="user-dialog-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id="user-dialog-title" className="text-lg font-semibold">
            {roleLabels[userRole]} {isEditing ? '수정' : '등록'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="사용자 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <fieldset
            disabled={saving}
            className="min-h-0 space-y-4 overflow-y-auto px-6 py-5 disabled:opacity-60"
          >
            {[
              { name: 'name', label: '이름', autoComplete: 'name' },
              { name: 'username', label: '아이디', autoComplete: 'off' },
            ].map(field => (
              <div key={field.name}>
                <label
                  htmlFor={`register-${field.name}`}
                  className="mb-2 block text-sm font-medium"
                >
                  {field.label}{' '}
                  <span className="text-error" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id={`register-${field.name}`}
                  name={field.name}
                  autoComplete={field.autoComplete}
                  required
                  defaultValue={user?.[field.name] ?? ''}
                  onChange={event => event.target.setCustomValidity('')}
                  className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
                />
              </div>
            ))}
            {userRole === 'student' && (
              <div className="space-y-2">
                <p className="text-sm font-medium" aria-hidden="true">
                  담당 교수
                </p>
                <CustomDropdown
                  multiple
                  ariaLabel="담당 교수"
                  placeholder="담당 교수 선택"
                  value={professorIds}
                  onChange={setProfessorIds}
                  options={professors.map(professor => ({
                    value: professor.id,
                    label: `${professor.name || professor.username} (${professor.username})`,
                    disabled:
                      professor.status !== 'active' && !assignedProfessorIds.includes(professor.id),
                  }))}
                  disabled={saving || !canEditProfessors}
                  className="[&>button]:h-11"
                />
              </div>
            )}
            {!isEditing &&
              [
                { name: 'password', label: '초기 비밀번호' },
                { name: 'confirmPassword', label: '초기 비밀번호 확인' },
              ].map(field => (
                <PasswordField
                  key={field.name}
                  {...field}
                  required
                  onChange={event =>
                    event.currentTarget.form.elements
                      .namedItem('confirmPassword')
                      .setCustomValidity('')
                  }
                />
              ))}
            {isEditing && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium">비밀번호</span>
                <button
                  type="button"
                  onClick={() => setResetPasswordOpen(true)}
                  className={secondaryButtonClass}
                >
                  비밀번호 초기화
                </button>
              </div>
            )}
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium" aria-hidden="true">
                상태
              </p>
              <StatusToggle
                label="상태"
                showState={false}
                checked={status === 'active'}
                onChange={checked => setStatus(checked ? 'active' : 'inactive')}
              />
            </div>
            {isEditing && (
              <dl className="flex items-center justify-between gap-4 border-t border-border pt-4 text-sm">
                <dt className="text-muted">생성일</dt>
                <dd>{formatCreatedAt(user.createdAt)}</dd>
              </dl>
            )}
          </fieldset>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-6 py-4">
            {isEditing && onDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-error px-4 text-sm font-semibold text-surface hover:bg-error/90"
              >
                삭제
              </button>
            )}
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className={secondaryButtonClass}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {saving ? '저장 중' : isEditing ? '저장' : '등록'}
              </button>
            </div>
          </footer>
        </form>
      </dialog>
      {resetPasswordOpen && (
        <PasswordResetDialog
          user={user}
          onReset={onResetPassword}
          onClose={() => setResetPasswordOpen(false)}
        />
      )}
      {confirmDelete && (
        <DeleteConfirmDialog
          name={user.name || user.username}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            try {
              onDelete();
              toast.success('사용자가 삭제되었습니다.');
              onClose();
            } catch (error) {
              toast.error(error.message);
            }
          }}
        />
      )}
    </ModalPortal>
  );
}
