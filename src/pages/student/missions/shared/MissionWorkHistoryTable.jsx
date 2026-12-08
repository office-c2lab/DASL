export default function MissionWorkHistoryTable({ caption, columns, children }) {
  return (
    <table className="w-full min-w-[48rem] table-auto text-left text-xs">
      <caption className="sr-only">{caption}</caption>
      <thead className="sticky top-0 z-10 bg-background text-muted">
        <tr>
          {columns.map(([label, width, columnSpan = 1]) => (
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
      <tbody className="divide-y divide-border">{children}</tbody>
    </table>
  );
}
