import { Construction } from 'lucide-react';

export default function WorkspacePage({ title }) {
  return (
    <section aria-label={title}>
      <div className="flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <Construction size={32} className="mb-4 text-primary" aria-hidden="true" />
        <p className="font-semibold text-text">준비 중인 기능입니다</p>
      </div>
    </section>
  );
}
