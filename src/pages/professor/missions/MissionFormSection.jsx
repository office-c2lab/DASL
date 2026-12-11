import { useId } from 'react';

export default function MissionFormSection({ title, children }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 gap-5 border-b border-border pb-8 last:border-0 last:pb-0 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-8"
    >
      <h2 id={id} className="text-base font-semibold text-text">
        {title}
      </h2>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}
