import { LoaderCircle } from 'lucide-react';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import MissionSourceShape from './MissionSourceShape';

const cellText = value => (value instanceof Date ? value.toISOString() : String(value ?? ''));

export default function MissionSourceData({ dataset, ...props }) {
  const { source } = props;
  const localShape = dataset && !dataset.remote && !source.loading && !source.error;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <MissionSourceTable {...props} />
      {dataset && (dataset.remote || localShape) && (
        <footer className="shrink-0 border-t border-border pt-3 text-xs text-muted tabular-nums">
          {dataset.remote ? (
            <MissionSourceShape datasetId={dataset.id} />
          ) : (
            <p>
              전체 {source.rows.length.toLocaleString('ko-KR')}행 ·{' '}
              {source.columns.length.toLocaleString('ko-KR')}열
            </p>
          )}
        </footer>
      )}
    </div>
  );
}

function MissionSourceTable({
  datasetName,
  source,
  dataLabel = '원본 데이터',
  rowNumberLabel = '행',
  formatValue = cellText,
}) {
  if (source.loading)
    return (
      <div
        role="status"
        className="flex min-h-56 flex-1 flex-col items-center justify-center gap-3 py-8 text-sm text-muted lg:min-h-0"
      >
        <LoaderCircle
          size={24}
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
        {dataLabel}를 불러오는 중입니다.
      </div>
    );
  if (source.error)
    return (
      <div
        role="alert"
        className="flex min-h-56 flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-sm text-muted lg:min-h-0"
      >
        <p>{source.error}</p>
        <button type="button" onClick={source.retry} className={secondaryButtonClass}>
          다시 불러오기
        </button>
      </div>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
        tabIndex={0}
        aria-label={`${datasetName} ${dataLabel} 스크롤 영역`}
        className="min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        <table className="dataset-table w-max min-w-full text-left text-sm">
          <caption className="sr-only">
            {datasetName} {dataLabel}
          </caption>
          <thead className="sticky top-0 z-10 bg-background text-xs text-muted">
            <tr>
              <th
                scope="col"
                className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
              >
                {rowNumberLabel}
              </th>
              {source.columns.map(column => (
                <th
                  key={column}
                  scope="col"
                  className="border-b border-border px-3 py-3 font-medium whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {source.rows.map((row, index) => (
              <tr key={index}>
                <th scope="row" className="px-3 py-3 text-xs font-normal text-muted tabular-nums">
                  {index + 1}
                </th>
                {source.columns.map((column, columnIndex) => {
                  const text = formatValue(row[columnIndex]);
                  return (
                    <td
                      key={column}

                      className="px-3 py-3 whitespace-nowrap"
                    >
                      {text.trim() ? text : <span className="text-disabled">빈 값</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
