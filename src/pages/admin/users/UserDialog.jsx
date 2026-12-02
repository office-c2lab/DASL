import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { toast } from 'sonner';
import StatusToggle from '../../../components/forms/StatusToggle';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import { roleLabels } from '../../../stores/useAuthStore';
import { formatCreatedAt, isUsernameTaken } from './userList';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

const buttonClass =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue';

export default function UserDialog({ userRole, users, user, onSave, onDelete, onClose }) {
  const isEditing = Boolean(user);
  const dialogRef = useRef(null);
  const [status, setStatus] = useState(user?.status === 'inactive' ? 'inactive' : 'active');
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const fields = ['name', 'username', 'university'];
    const draft = Object.fromEntries(
      fields.map(field => [field, String(values.get(field)).trim()])
    );
    for (const field of fields) {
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
    const confirmation = form.elements.namedItem('confirmPassword');
    confirmation.setCustomValidity('');
    if (values.get('password') !== values.get('confirmPassword')) {
      confirmation.setCustomValidity('비밀번호가 일치하지 않습니다.');
      confirmation.reportValidity();
      return;
    }
    onSave({
      ...user,
      ...draft,
      id: user?.id ?? crypto.randomUUID(),
      role: userRole,
      status,
      createdAt: user?.createdAt ?? new Date().toISOString(),
    });
    toast.success(
      isEditing ? '사용자 정보가 저장되었습니다.' : `${roleLabels[userRole]} 등록이 완료되었습니다.`
    );
    onClose();
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        onCancel={event => {
          event.preventDefault();
          onClose();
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
            aria-label="사용자 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
            {[
              { name: 'name', label: '이름', autoComplete: 'name' },
              { name: 'username', label: '아이디', autoComplete: 'off' },
              { name: 'university', label: '소속 대학', autoComplete: 'organization' },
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
            {[
              { name: 'password', label: isEditing ? '비밀번호 수정' : '초기 비밀번호' },
              {
                name: 'confirmPassword',
                label: isEditing ? '비밀번호 확인' : '초기 비밀번호 확인',
              },
            ].map(field => (
              <div key={field.name}>
                <label
                  htmlFor={`register-${field.name}`}
                  className="mb-2 block text-sm font-medium"
                >
                  {field.label}{' '}
                  {!isEditing && (
                    <span className="text-error" aria-hidden="true">
                      *
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    id={`register-${field.name}`}
                    name={field.name}
                    type={visiblePasswords[field.name] ? 'text' : 'password'}
                    autoComplete="new-password"
                    required={!isEditing}
                    onChange={event =>
                      event.currentTarget.form.elements
                        .namedItem('confirmPassword')
                        .setCustomValidity('')
                    }
                    className="block h-11 w-full rounded-lg border border-border bg-surface pr-12 pl-3 text-sm focus:border-primary focus:outline-2 focus:outline-primary"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVisiblePasswords(values => ({
                        ...values,
                        [field.name]: !values[field.name],
                      }))
                    }
                    aria-label={`${field.label} ${visiblePasswords[field.name] ? '숨기기' : '보기'}`}
                    aria-pressed={Boolean(visiblePasswords[field.name])}
                    aria-controls={`register-${field.name}`}
                    className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-soft-blue hover:text-primary"
                  >
                    {visiblePasswords[field.name] ? (
                      <Eye size={17} aria-hidden="true" />
                    ) : (
                      <EyeOff size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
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
          </div>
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
              <button type="button" onClick={onClose} className={secondaryButtonClass}>
                취소
              </button>
              <button type="submit" className={buttonClass}>
                {isEditing ? '저장' : '등록'}
              </button>
            </div>
          </footer>
        </form>
      </dialog>
      {confirmDelete && (
        <DeleteConfirmDialog
          name={user.name || user.username}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            onDelete();
            toast.success('사용자가 삭제되었습니다.');
            onClose();
          }}
        />
      )}
    </>
  );
}
