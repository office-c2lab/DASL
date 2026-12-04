import { useEffect, useId, useRef } from 'react';
import { CheckCircle2, Circle, LoaderCircle } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { restoreSteps } from './backupData';

export default function RestoreProgressDialog({ job }) {
  const dialogRef = useRef(null);
  const id = useId();
  const progress = Math.max(0, Math.min(100, Math.round(job.progress ?? 0)));
  const steps =
    job.currentStep === 'rollback'
      ? [
          ...restoreSteps,
          { key: 'rollback', label: '안전 백업으로 복원', progressLabel: '안전 백업으로 복원 중' },
        ]
      : restoreSteps;
  const current = steps.find(step => step.key === job.currentStep) ?? steps[0];
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        tabIndex={-1}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description ${id}-notice`}
        onCancel={event => event.preventDefault()}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl shadow-navy/10 focus:outline-none open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="shrink-0 border-b border-border px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              데이터 복구 진행 중
            </h2>
            <LoaderCircle
              size={20}
              aria-hidden="true"
              className="shrink-0 animate-spin text-primary motion-reduce:animate-none"
            />
          </div>
          <p id={`${id}-description`} className="mt-3 text-sm text-muted">
            시스템 데이터를 복구하고 있습니다.
          </p>
        </header>
        <div className="min-h-0 space-y-5 overflow-y-auto px-6 py-6">
          <div>
            <div className="mb-3 flex items-end justify-between gap-4">
              <p className="text-5xl font-semibold text-primary tabular-nums" aria-hidden="true">
                {progress}%
              </p>
              <p className="text-right text-sm text-muted" aria-live="polite" aria-atomic="true">
                {current.progressLabel}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="전체 데이터 복구 진행도"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-linear motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <ol className="space-y-5 text-sm">
            {steps.map(step => {
              const completed = job.completedSteps?.includes(step.key);
              const running = !completed && current.key === step.key;
              const Icon = completed ? CheckCircle2 : running ? LoaderCircle : Circle;
              return (
                <li
                  key={step.key}
                  aria-current={running ? 'step' : undefined}
                  className={`flex items-center justify-between gap-4 ${completed || running ? 'text-text' : 'text-muted'}`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      size={17}
                      aria-hidden="true"
                      className={`shrink-0 ${completed ? 'text-success' : running ? 'animate-spin text-primary motion-reduce:animate-none' : 'fill-current text-disabled'}`}
                    />
                    {step.label}
                  </span>
                  <span
                    className={`shrink-0 text-xs font-medium ${completed ? 'text-success' : running ? 'text-primary' : 'text-muted'}`}
                  >
                    {completed ? '완료' : running ? '진행 중' : '대기'}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <footer
          id={`${id}-notice`}
          className="shrink-0 border-t border-border px-6 py-5 text-sm text-muted"
        >
          복구가 진행되는 동안 데이터 변경 및 추가 백업 요청이 제한됩니다.
        </footer>
      </dialog>
    </ModalPortal>
  );
}
