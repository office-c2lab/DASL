import { Construction } from 'lucide-react';

export default function WorkspacePage({ title, section }) {
  return (
    <section>
      {section && <p className="mb-2 text-sm text-muted">{section}</p>}
      <h1 className="text-2xl font-bold text-text">{title}</h1>
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <Construction size={32} className="mb-4 text-primary" aria-hidden="true" />
        <p className="font-semibold text-text">준비 중인 기능입니다</p>
        <p className="mt-2 text-sm text-muted">{title} 기능이 이곳에 제공될 예정입니다.</p>
      </div>
    </section>
  );
}
