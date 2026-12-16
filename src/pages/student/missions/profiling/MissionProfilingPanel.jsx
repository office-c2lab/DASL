import { panelTitleClass } from '../../../../layout/panelStyles';
import { CirclePlay, LoaderCircle } from 'lucide-react';
import PanelCloseButton from '../../../../components/panels/PanelCloseButton';

export default function MissionProfilingPanel({ onRun, runDisabled, busy, message, children }) {
  const profilingAction = (
    <footer aria-label="프로파일링 실행" className="shrink-0 space-y-3 border-t border-border p-4">
      {message && (
        <p role="status" className="text-xs leading-5 text-muted">
          {message}
        </p>
      )}
      <button
        type="button"
        onClick={onRun}
        disabled={runDisabled}
        aria-busy={busy}
        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-surface hover:bg-deep-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
      >
        {busy ? (
          <LoaderCircle
            size={16}
            className="shrink-0 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <CirclePlay size={16} className="shrink-0" aria-hidden="true" />
        )}
        {busy ? '프로파일링 중' : '프로파일링 실행'}
      </button>
    </footer>
  );
  return (
    <section
      aria-label="품질 검토 도구"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-surface"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className={panelTitleClass}>품질 검토</h2>
        <PanelCloseButton ariaLabel="품질 검토 패널 닫기" />
      </header>
      {children({ profilingAction })}
    </section>
  );
}
