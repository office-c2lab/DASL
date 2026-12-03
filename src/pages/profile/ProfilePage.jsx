import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { secondaryButtonClass } from '../../components/buttons/buttonStyles';
import { roleLabels, useAuthStore } from '../../stores/useAuthStore';

const cardClass = 'rounded-2xl border border-border bg-surface px-4 sm:px-6';
const buttonClass =
  'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue hover:text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const inputClass =
  'block h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-2 focus:outline-primary';

function InfoRow({ label, children, action }) {
  return (
    <div className="border-b border-border text-sm last:border-b-0">
      <div className="flex min-h-17 items-center gap-3 py-4">
        <dt className="w-24 shrink-0 text-muted sm:w-32">{label}</dt>
        <dd className="min-w-0 flex-1 break-words text-text">{children}</dd>
        {action && <dd className="shrink-0">{action}</dd>}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const role = useAuthStore(state => state.role);
  const name = useAuthStore(state => state.name);
  const profile = useAuthStore(state => state.profile);
  const updateName = useAuthStore(state => state.updateName);
  const savePassword = useAuthStore(state => state.changePassword);
  const [editing, setEditing] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});

  function toggleEditor(next) {
    setEditing(editing === next ? null : next);
    setDraftName(name);
    setVisiblePasswords({});
  }

  function saveName(event) {
    event.preventDefault();
    if (!draftName.trim()) {
      event.currentTarget.elements.namedItem('name').setCustomValidity('이름을 입력해 주세요.');
      event.currentTarget.reportValidity();
      return;
    }
    try {
      updateName(draftName.trim());
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setEditing(null);
    toast.success('이름이 저장되었습니다.');
  }

  async function changePassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const confirmation = form.elements.namedItem('confirmPassword');
    confirmation.setCustomValidity('');
    if (values.get('newPassword') !== values.get('confirmPassword')) {
      confirmation.setCustomValidity('새 비밀번호가 일치하지 않습니다.');
      confirmation.reportValidity();
      return;
    }
    try {
      await savePassword(String(values.get('currentPassword')), String(values.get('newPassword')));
      setEditing(null);
      toast.success('비밀번호가 변경되었습니다.');
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <section aria-label="내 정보" className="space-y-4">
      <div className={`${cardClass} py-2 sm:py-3`}>
        <dl>
          <InfoRow
            label="이름"
            action={
              editing === 'name' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className={secondaryButtonClass}
                  >
                    취소
                  </button>
                  <button type="submit" form="name-editor" className={buttonClass}>
                    저장
                  </button>
                </div>
              ) : (
                <button type="button" className={buttonClass} onClick={() => toggleEditor('name')}>
                  수정
                </button>
              )
            }
          >
            {editing === 'name' ? (
              <form id="name-editor" onSubmit={saveName}>
                <input
                  ref={element => element?.focus()}
                  aria-label="이름"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={draftName}
                  onChange={event => {
                    event.target.setCustomValidity('');
                    setDraftName(event.target.value);
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Escape') setEditing(null);
                  }}
                  className="h-9 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-2 focus:outline-primary"
                />
              </form>
            ) : (
              name
            )}
          </InfoRow>
          <InfoRow label="아이디">{profile.username || '미등록'}</InfoRow>
          <InfoRow label="소속 대학">{profile.university || '미등록'}</InfoRow>
          <InfoRow label="역할">{roleLabels[role]}</InfoRow>
        </dl>
      </div>

      <div className={`${cardClass} py-4 sm:py-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-text">비밀번호</p>
            <p className="mt-1 text-sm text-muted">
              계정 보호를 위해 비밀번호를 변경할 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            className={buttonClass}
            onClick={() => toggleEditor('password')}
            aria-expanded={editing === 'password'}
            aria-controls="password-editor"
          >
            비밀번호 변경
          </button>
        </div>
        {editing === 'password' && (
          <form
            id="password-editor"
            onSubmit={changePassword}
            className="mt-5 space-y-4 border-t border-border pt-4"
          >
            {[
              { name: 'currentPassword', label: '현재 비밀번호', autoComplete: 'current-password' },
              { name: 'newPassword', label: '새 비밀번호', autoComplete: 'new-password' },
              { name: 'confirmPassword', label: '새 비밀번호 확인', autoComplete: 'new-password' },
            ].map(field => (
              <div key={field.name}>
                <label htmlFor={field.name} className="text-sm font-medium text-text">
                  {field.label}
                </label>
                <div className="relative mt-2">
                  <input
                    id={field.name}
                    name={field.name}
                    type={visiblePasswords[field.name] ? 'text' : 'password'}
                    autoComplete={field.autoComplete}
                    required
                    className={`${inputClass} pr-12`}
                    onChange={event => event.target.setCustomValidity('')}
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
                    aria-controls={field.name}
                    className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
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
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className={secondaryButtonClass}
              >
                취소
              </button>
              <button type="submit" className={buttonClass}>
                변경
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
