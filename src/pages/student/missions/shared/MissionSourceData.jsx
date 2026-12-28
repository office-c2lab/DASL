import { useCallback } from 'react';
import { LoaderCircle } from 'lucide-react';
import VirtualDataTable from '../../../../components/table/VirtualDataTable';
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
  const getCellText = useCallback((row, column) => formatValue(row[column]), [formatValue]);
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
    <VirtualDataTable
      caption={`${datasetName} ${dataLabel}`}
      ariaLabel={`${datasetName} ${dataLabel} 스크롤 영역`}
      columns={source.columns}
      rows={source.rows}
      getCellText={getCellText}
      rowNumberLabel={rowNumberLabel}
    />
  );
}
