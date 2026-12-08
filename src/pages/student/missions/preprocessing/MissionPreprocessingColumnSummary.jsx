import {
  getPreprocessingColumnSummary,
  getPreprocessingColumnType,
  isMissingValue,
} from './missionPreprocessing';

export default function MissionPreprocessingColumnSummary({ table, column, criterion, kind }) {
  const columnIndex = table.columns.indexOf(column);
  if (columnIndex < 0 || !['missing', 'outlier'].includes(kind)) return null;
  if (
    kind === 'outlier' &&
    !['integer', 'real'].includes(getPreprocessingColumnType(table, column))
  )
    return null;

  const summary =
    kind === 'outlier' ? getPreprocessingColumnSummary(table, column, criterion) : null;
  const missing =
    kind === 'missing' ? table.rows.filter(row => isMissingValue(row[columnIndex])).length : 0;

  return (
    <section aria-label="대상 컬럼 현황" className="rounded-lg bg-background p-3 text-xs">
      <dl className="text-muted">
        <div className="flex justify-between gap-2">
          <dt>
            {kind === 'missing'
              ? '결측값'
              : `이상값 (${criterion === 'zscore' ? 'Z-score' : 'IQR'})`}
          </dt>
          <dd className="font-semibold text-text tabular-nums">
            {kind === 'missing'
              ? `${missing.toLocaleString()} / ${table.rows.length.toLocaleString()}행`
              : summary.outliers === null
                ? '계산 불가'
                : `${summary.outliers.toLocaleString()}행`}
          </dd>
        </div>
      </dl>
      {summary?.outlierReason && (
        <p className="mt-2 leading-5 text-muted">{summary.outlierReason}</p>
      )}
    </section>
  );
}
