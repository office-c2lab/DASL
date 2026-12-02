import { UserRound } from 'lucide-react';
import { roleLabels, useAuthStore } from '../../stores/useAuthStore';

export default function ProfilePage() {
  const role = useAuthStore(state => state.role);
  const name = useAuthStore(state => state.name);
  return (
    <section aria-label="내 정보">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-6 flex size-12 items-center justify-center rounded-full bg-soft-blue text-primary">
          <UserRound size={24} aria-hidden="true" />
        </div>
        <dl className="space-y-5">
          <div>
            <dt className="text-sm text-muted">역할</dt>
            <dd className="mt-1 font-medium text-text">{roleLabels[role]}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">이름</dt>
            <dd className="mt-1 break-words font-medium text-text">{name}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
