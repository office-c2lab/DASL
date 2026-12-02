import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import PasswordField from '../../../components/forms/PasswordField';
import ModalPortal from '../../../components/dialogs/ModalPortal';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function PasswordResetDialog({ user, onReset, onClose }) {
  const dialogRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const confirmation = form.elements.namedItem('confirmPassword');
    confirmation.setCustomValidity('');
    if (values.get('password') !== values.get('confirmPassword')) {
      confirmation.setCustomValidity('비밀번호가 일치하지 않습니다.');
      confirmation.reportValidity();
      return;
    }
    if (!onReset) {
      toast.error('비밀번호 초기화를 처리할 수 없습니다.');
      return;
    }
    setSubmitting(true);
    try {
      await onReset(user.id, values.get('password'));
      toast.success('비밀번호가 초기화되었습니다.');
      onClose();
    } catch {
      toast.error('비밀번호 초기화를 처리할 수 없습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby="password-reset-title"
        onCancel={event => {
          event.preventDefault();
          if (!submitting) onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id="password-reset-title" className="text-lg font-semibold">
            비밀번호 초기화
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="비밀번호 초기화 창 닫기"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background disabled:cursor-not-allowed"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <fieldset disabled={submitting} className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
            <p className="break-words text-sm text-muted">
              {user.name} · {user.username}
            </p>
            {[
              { name: 'password', label: '새 비밀번호' },
              { name: 'confirmPassword', label: '새 비밀번호 확인' },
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
          </fieldset>
          <footer className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className={secondaryButtonClass}
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? '처리 중' : '초기화'}
            </button>
          </footer>
        </form>
      </dialog>
    </ModalPortal>
  );
}
