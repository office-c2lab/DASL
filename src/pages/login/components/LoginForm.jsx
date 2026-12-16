import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../../stores/useAuthStore';
import { getRoleHomePath } from '../../../routes/navigation';

function readSavedId(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export default function LoginForm({ role = 'student', roleLabel = '학생' }) {
  const accountLabel = role === 'student' ? '학번' : '아이디';
  const savedIdKey = `dasl.savedLoginId.${role}`;
  const navigate = useNavigate();
  const login = useAuthStore(state => state.login);
  const [savedId] = useState(() => readSavedId(savedIdKey));
  const [username, setUsername] = useState(savedId);
  const [rememberId, setRememberId] = useState(Boolean(savedId));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function changeRememberId(checked) {
    setRememberId(checked);
    if (!checked) {
      try {
        localStorage.removeItem(savedIdKey);
      } catch {
        setMessage(`브라우저에서 ${accountLabel} 저장 설정을 변경할 수 없습니다.`);
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (rememberId) localStorage.setItem(savedIdKey, username.trim());
      else localStorage.removeItem(savedIdKey);
    } catch {
      // Optional ID storage must not block the temporary login flow.
    }
    try {
      if (!username.trim() || !password) await login(role);
      else await login(role, username, password);
      navigate(getRoleHomePath(role), { replace: true });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'mt-2 h-12 w-full rounded-lg border border-border bg-surface px-3 text-base text-text placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary';

  return (
    <>
      <section aria-labelledby="login-title">
        <h1 id="login-title" className="text-2xl font-bold">
          {roleLabel} 로그인
        </h1>
        <p className="mt-1 text-base text-muted">발급받은 {roleLabel} 계정으로 로그인해 주세요.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="username" className="text-base font-medium text-muted">
              {accountLabel}
            </label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              placeholder={role === 'student' ? '학번을 입력해 주세요.' : '아이디를 입력해 주세요.'}
              value={username}
              onChange={event => setUsername(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="password" className="text-base font-medium text-muted">
              비밀번호
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="비밀번호를 입력해 주세요."
                value={password}
                onChange={event => setPassword(event.target.value)}
                className={`${inputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                aria-pressed={showPassword}
                className="absolute right-1 bottom-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-soft-blue hover:text-primary"
              >
                {showPassword ? (
                  <Eye size={17} aria-hidden="true" />
                ) : (
                  <EyeOff size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm text-muted">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={rememberId}
                onChange={event => changeRememberId(event.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              {accountLabel} 저장
            </label>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full cursor-pointer rounded-lg bg-primary text-base font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? '로그인 중' : '로그인'}
          </button>
          {message && (
            <p
              role="status"
              className="rounded-lg bg-soft-blue p-3 text-base leading-6 text-deep-blue"
            >
              {message}
            </p>
          )}
        </form>
        <p className="mt-7 border-t border-border pt-6 text-center text-sm leading-5 text-muted">
          계정 발급 및 비밀번호 관련 문의는 관리자에게 연락해 주세요.
        </p>
      </section>
    </>
  );
}
