import { useVirtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { estimateTextWidth, getTableColumnWidths } from './tableColumnWidths';

// Row heights include the bottom border and must match the cell padding below.
const densities = {
  default: { fontSize: 14, rowHeight: 45, table: 'text-sm', cell: 'px-3 py-3' },
  small: { fontSize: 12, rowHeight: 41, table: 'text-xs', cell: 'px-3 py-3' },
  compact: { fontSize: 12, rowHeight: 33, table: 'text-xs', cell: 'px-3 py-2' },
};
const defaultCellText = (row, column) => String(row[column] ?? '');
// Renders the first screen before the scroll area has been measured.
const initialRect = { width: 1280, height: 640 };
const emptyValue = <span className="text-disabled">빈 값</span>;

/**
 * Table for data that grows with a dataset. Only visible rows and columns are rendered.
 * Keep `rows`, `columns` and `getCellText` referentially stable to avoid measuring again.
 */
export default function VirtualDataTable({
  caption,
  ariaLabel,
  columns,
  rows,
  getCellText = defaultCellText,
  renderCell,
  renderHeader,
  rowNumberLabel,
  rowHeaderColumn = -1,
  getRowKey,
  getRowProps,
  density = 'default',
  className = 'min-h-0 flex-1 overscroll-contain',
}) {
  const scrollRef = useRef(null);
  const { fontSize, rowHeight, table: tableClass, cell: cellClass } = densities[density];
  const widths = useMemo(
    () => getTableColumnWidths({ headers: columns, rows, getCellText, fontSize }),
    [columns, rows, getCellText, fontSize]
  );
  const numberWidth = rowNumberLabel
    ? Math.ceil(
        Math.max(estimateTextWidth(rowNumberLabel, 13), estimateTextWidth(String(rows.length), 12))
      ) + 24
    : 0;
  // eslint-disable-next-line react-hooks/incompatible-library -- the virtualizers stay in this component
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    initialRect,
    overscan: 10,
  });
  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    count: columns.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: index => widths[index],
    paddingStart: numberWidth,
    initialRect,
    overscan: 3,
  });
  useLayoutEffect(() => columnVirtualizer.measure(), [columnVirtualizer, widths]);
  useLayoutEffect(() => rowVirtualizer.measure(), [rowVirtualizer, rowHeight]);

  const visibleRows = rowVirtualizer.getVirtualItems();
  const visibleColumns = columnVirtualizer.getVirtualItems();
  const totalHeight = rowVirtualizer.getTotalSize();
  const totalWidth = columnVirtualizer.getTotalSize();
  const top = visibleRows[0]?.start ?? 0;
  const bottom = totalHeight - (visibleRows.at(-1)?.end ?? 0);
  const left = (visibleColumns[0]?.start ?? numberWidth) - numberWidth;
  const right = totalWidth - (visibleColumns.at(-1)?.end ?? numberWidth);
  const cellCount =
    visibleColumns.length + (rowNumberLabel ? 1 : 0) + (left > 0 ? 1 : 0) + (right > 0 ? 1 : 0);
  const columnOffset = rowNumberLabel ? 2 : 1;
  const spacerRow = height =>
    height > 0 && (
      <tr aria-hidden="true" style={{ height }}>
        <td colSpan={Math.max(1, cellCount)} className="border-0 p-0" />
      </tr>
    );
  const spacerCell = width => width > 0 && <td aria-hidden="true" className="p-0" />;

  return (
    <div
      ref={scrollRef}
      tabIndex={0}
      aria-label={ariaLabel}
      className={`overflow-auto [overflow-anchor:none] ${className}`}
    >
      <table
        aria-rowcount={rows.length + 1}
        aria-colcount={columns.length + columnOffset - 1}
        className={`dataset-table min-w-full table-fixed text-left ${tableClass}`}
        style={{ width: totalWidth }}
      >
        <caption className="sr-only">{caption}</caption>
        <colgroup>
          {rowNumberLabel && <col style={{ width: numberWidth }} />}
          {left > 0 && <col style={{ width: left }} />}
          {visibleColumns.map(column => (
            <col key={column.key} style={{ width: column.size }} />
          ))}
          {right > 0 && <col style={{ width: right }} />}
        </colgroup>
        <thead className="sticky top-0 z-10 bg-background text-xs text-muted">
          <tr aria-rowindex={1}>
            {rowNumberLabel && (
              <th
                scope="col"
                aria-colindex={1}
                className={`border-b border-border font-medium whitespace-nowrap ${cellClass}`}
              >
                {rowNumberLabel}
              </th>
            )}
            {spacerCell(left)}
            {visibleColumns.map(({ key, index, size }) => (
              <th
                key={key}
                scope="col"
                aria-colindex={index + columnOffset}
                title={
                  estimateTextWidth(columns[index], 13) + 24 > size ? columns[index] : undefined
                }
                className={`truncate border-b border-border font-medium ${cellClass}`}
              >
                {renderHeader ? renderHeader(index) : columns[index]}
              </th>
            ))}
            {spacerCell(right)}
          </tr>
        </thead>
        <tbody>
          {spacerRow(top)}
          {visibleRows.map(({ index: rowIndex }) => {
            const row = rows[rowIndex];
            const { className: rowClass = '', ...rowProps } = getRowProps?.(row, rowIndex) ?? {};
            return (
              <tr
                key={getRowKey ? getRowKey(row, rowIndex) : rowIndex}
                aria-rowindex={rowIndex + 2}
                style={{ height: rowHeight }}
                className={`border-b border-border ${rowClass}`}
                {...rowProps}
              >
                {rowNumberLabel && (
                  <th
                    scope="row"
                    aria-colindex={1}
                    className={`text-xs font-normal text-muted tabular-nums ${cellClass}`}
                  >
                    {rowIndex + 1}
                  </th>
                )}
                {spacerCell(left)}
                {visibleColumns.map(({ key, index, size }) => {
                  const text = getCellText(row, index);
                  const Cell = index === rowHeaderColumn ? 'th' : 'td';
                  return (
                    <Cell
                      key={key}
                      scope={Cell === 'th' ? 'row' : undefined}
                      aria-colindex={index + columnOffset}
                      title={estimateTextWidth(text, fontSize) + 24 > size ? text : undefined}
                      className={`truncate text-text ${Cell === 'th' ? 'font-medium' : ''} ${cellClass}`}
                    >
                      {renderCell ? renderCell(row, index, text) : text.trim() ? text : emptyValue}
                    </Cell>
                  );
                })}
                {spacerCell(right)}
              </tr>
            );
          })}
          {spacerRow(bottom)}
        </tbody>
      </table>
    </div>
  );
}
