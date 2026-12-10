import { useEffect, useId, useRef } from 'react';
import { ArrowDown, CircleCheck, CircleX, X } from 'lucide-react';
import ModalPortal from '../../../../components/dialogs/ModalPortal';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';

const sampleA = [
  ['G01', 10],
  ['G02', 20],
  ['G03', 30],
];
const sampleB = [
  ['G03', 300],
  ['G01', 100],
  ['G02', 200],
];
const joined = sampleA.map(([code, value]) => [
  code,
  value,
  sampleB.find(row => row[0] === code)[1],
]);
const format = value => (typeof value === 'number' ? value.toLocaleString('ko-KR') : value);

function SampleTable({ title, columns, rows, highlight = false }) {
  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">{title}</caption>
        <thead className="text-muted">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column}
                className={`border-b border-border px-2 py-2 font-medium whitespace-nowrap ${index === 0 && highlight ? 'text-primary' : ''}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((value, position) => (
                <td key={position} className="px-2 py-2 whitespace-nowrap tabular-nums">
                  <span
                    className={
                      highlight && position === 0
                        ? 'block rounded bg-soft-blue px-2 py-1 text-primary'
                        : ''
                    }
                  >
                    {format(value)}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MissionLinkageKeyGuideDialog({ onClose }) {
  const dialogRef = useRef(null);
  const confirmRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    confirmRef.current?.focus();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-pretty break-keep text-text shadow-xl shadow-navy/10 open:flex open:flex-col backdrop:bg-navy/40"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 px-5 pt-4">
          <h2 id={titleId} className="text-lg font-semibold">
            연결 기준 안내
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="연결 기준 안내 닫기"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <p id={descriptionId} className="text-sm leading-6 text-muted">
            연결 기준은 서로 다른 데이터에서 같은 대상을 찾는 기준입니다.
          </p>
          <p className="mt-2 text-xs text-muted">설명용 예시</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              ['데이터셋 A', ['그룹 코드', '값 A'], sampleA],
              ['데이터셋 B', ['분류 코드', '값 B'], sampleB],
            ].map(([name, columns, rows]) => (
              <section key={name} className="min-w-0 rounded-xl border border-border p-3">
                <h3 className="mb-2 text-sm font-medium">{name}</h3>
                <SampleTable
                  title={`${name} 설명용 예시`}
                  columns={columns}
                  rows={rows}
                  highlight
                />
              </section>
            ))}
          </div>
          <div aria-hidden="true" className="mx-auto my-4 flex w-1/2 flex-col items-center">
            <div className="h-3 w-full border-x border-b border-disabled" />
            <span className="-mt-2 rounded bg-soft-blue px-4 py-1 text-xs text-primary">
              기준 값 일치
            </span>
            <ArrowDown size={18} className="text-disabled" />
          </div>
          <section className="rounded-xl bg-background p-3">
            <h3 className="mb-2 text-sm font-medium text-primary">연계 결과</h3>
            <SampleTable
              title="기준 값으로 연결한 설명용 연계 결과"
              columns={['그룹 코드', '값 A', '값 B']}
              rows={joined}
            />
          </section>
          <p className="mt-3 text-sm leading-6 text-muted">
            행 순서나 컬럼 이름이 달라도 같은 대상을 나타내는 값이 같으면 연결할 수 있습니다.
          </p>
          <section className="mt-5 space-y-4 border-t border-border pt-4">
            <h3 className="text-sm font-semibold">연결 기준을 선택할 때 주의하세요</h3>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="inline-flex items-center gap-2">
                <CircleCheck size={14} aria-hidden="true" className="text-primary" />
                그룹 코드 = 분류 코드
              </p>
              <p className="text-muted">같은 의미라면 가능</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="inline-flex items-center gap-2">
                <CircleX size={14} aria-hidden="true" className="text-muted" />
                기준연도 = 수량
              </p>
              <p className="text-muted">서로 다른 의미</p>
            </div>
            <p className="text-xs leading-5 text-muted">
              <span className="block">유형이 같아도 컬럼의 의미와 값의 단위가 같아야 합니다.</span>
              <span className="block">개인 식별 컬럼은 연결 기준으로 사용할 수 없습니다.</span>
            </p>
          </section>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-5 py-4">
          <button ref={confirmRef} type="button" onClick={onClose} className={primaryButtonClass}>
            확인
          </button>
        </footer>
      </dialog>
    </ModalPortal>
  );
}
