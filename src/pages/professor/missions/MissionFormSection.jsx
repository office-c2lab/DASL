import { useId } from 'react';

export default function MissionFormSection({ title, children }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-5 border-b border-border pb-8 last:border-0 last:pb-0"
    >
      <h2 id={id} className="text-base font-semibold text-text">
        {title}
      </h2>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}
