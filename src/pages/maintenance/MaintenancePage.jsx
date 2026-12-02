import { Wrench } from 'lucide-react';

export default function MaintenancePage({ inspectionRequired = false, onRefresh }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10 sm:px-8">
      <section
        className="w-full max-w-3xl rounded-2xl bg-background px-6 py-10 text-center"
        aria-labelledby="maintenance-title"
      >
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-border text-muted">
          <Wrench size={27} aria-hidden="true" />
        </div>
        <h1 id="maintenance-title" className="text-xl font-semibold">
          시스템 점검 중입니다.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {inspectionRequired
            ? '시스템 복원 상태를 확인할 수 없어 유지보수 상태를 유지하고 있습니다. 시스템 점검 후 다시 이용해 주세요.'
            : '데이터 복구 작업으로 인해 서비스 이용이 일시적으로 제한됩니다. 작업 완료 후 다시 이용해 주세요.'}
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="mt-4 inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface hover:bg-deep-blue"
        >
          새로고침
        </button>
      </section>
    </main>
  );
}
