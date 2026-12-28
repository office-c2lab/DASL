import { panelTitleClass } from '../../../../layout/panelStyles';
import { CirclePlay, LoaderCircle } from 'lucide-react';
import PanelCloseButton from '../../../../components/panels/PanelCloseButton';
import { useState } from 'react';

export default function MissionProfilingPanel({
  onRun,
  runDisabled,
  busy,
  message,
  children,
  conditions,
  hasResult,
}) {
  const [tab, setTab] = useState('auto');
  const activeTab = tab === 'auto' ? (hasResult ? 'review' : 'settings') : tab;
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
      aria-label="프로파일링 도구"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-surface"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className={panelTitleClass}>데이터 프로파일링</h2>
        <PanelCloseButton ariaLabel="프로파일링 패널 닫기" />
      </header>
      <nav
        aria-label="프로파일링 도구 메뉴"
        className="flex shrink-0 gap-4 border-b border-border px-4"
      >
        {[
          ['settings', '프로파일링 설정'],
          ['review', '품질 검토'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeTab === value}
            disabled={busy || (value === 'review' && !hasResult)}
            onClick={() => setTab(value)}
            className={`min-h-11 cursor-pointer border-b-2 text-sm font-medium disabled:cursor-not-allowed disabled:text-disabled ${activeTab === value ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-primary'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      {activeTab === 'settings' ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{conditions}</div>
          {profilingAction}
        </>
      ) : (
        children({ profilingAction })
      )}
    </section>
  );
}
