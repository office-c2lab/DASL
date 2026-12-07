import { RotateCcw, RotateCw } from 'lucide-react';

function getOutcome(item) {
  if (item.kind === 'reset') return '원본 복원';
  const count = item.affected.toLocaleString();
  if (item.kind === 'role') return `${count}개 컬럼 설정`;
  if (item.kind === 'filter') return `${count}행 제외`;
  if (item.method === 'remove') return `${count}행 제거`;
  if (item.kind === 'type') return `${count}개 값 변경`;
  if (item.kind === 'missing') return `${count}개 값 대체`;
  if (item.kind === 'outlier')
    return `${count}개 이상값 ${item.method === 'check' ? '확인' : '대체'}`;
  return `${count}개 중복 행 확인`;
}

export default function MissionPreprocessingHistory({ history, disabled, onToggle }) {
  if (!history.length)
    return <p className="py-14 text-center text-sm text-muted">적용한 전처리 작업이 없습니다.</p>;

  return (
    <table className="w-full min-w-[48rem] table-auto text-left text-xs">
      <caption className="sr-only">전처리 작업별 조건과 처리 결과</caption>
      <thead className="sticky top-0 z-10 bg-background text-muted">
        <tr>
          {[
            ['순서', 'w-12'],
            ['작업', 'w-32'],
            ['대상 컬럼', 'w-28'],
            ['처리 조건', 'w-48'],
            ['처리 결과', 'min-w-72', 2],
            ['관리', 'w-28'],
          ].map(([label, width, columnSpan = 1]) => (
            <th
              key={label}
              scope={columnSpan > 1 ? 'colgroup' : 'col'}
              colSpan={columnSpan}
              className={`border-b border-border px-3 py-3 font-medium ${width}`}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {history.map((item, index) => (
          <tr key={index} className="align-top hover:bg-background">
            <td className="px-3 py-4 text-muted tabular-nums">{index + 1}</td>
            <th
              scope="row"
              className={`px-3 py-4 font-semibold break-keep ${item.reverted ? 'text-muted' : 'text-text'}`}
            >
              {item.label}
            </th>
            <td className="px-3 py-4 break-words text-text">
              {item.column === '__all__' ? '전체 컬럼' : item.column}
            </td>
            <td className="px-3 py-4 leading-5 whitespace-nowrap text-muted">{item.detail}</td>
            <td className="w-px min-w-36 py-4 pr-2 pl-3 text-left leading-5 font-medium whitespace-nowrap text-primary tabular-nums">
              {item.reverted ? <span className="text-muted">되돌린 작업</span> : getOutcome(item)}
            </td>
            <td className="min-w-36 py-4 pr-3 pl-2 text-left leading-5 whitespace-nowrap text-muted tabular-nums">
              남은 데이터 {item.rowCount.toLocaleString()}행
            </td>
            <td className="px-2 py-3">
              <button
                type="button"
                aria-label={`${index + 1}번 작업 ${item.reverted ? '다시 실행' : '되돌리기'}`}
                onClick={() => onToggle(index)}
                disabled={disabled}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
              >
                {item.reverted ? (
                  <RotateCw size={15} aria-hidden="true" />
                ) : (
                  <RotateCcw size={15} aria-hidden="true" />
                )}
                {item.reverted ? '다시 실행' : '되돌리기'}
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
