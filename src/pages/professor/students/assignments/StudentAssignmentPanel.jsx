import SearchField from '../../../../components/filters/SearchField';
import SelectionCheckbox from '../../../../components/forms/SelectionCheckbox';
import { useState } from 'react';

export default function StudentAssignmentPanel({
  title,
  students,
  selectedIds,
  onSelectionChange,
}) {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  const rows = students.filter(student =>
    String(student.name ?? '')
      .toLocaleLowerCase('ko-KR')
      .includes(keyword)
  );
  const allSelected = rows.length > 0 && rows.every(student => selectedIds.includes(student.id));
  const someSelected = rows.some(student => selectedIds.includes(student.id));
  function toggleAll(checked) {
    const visibleIds = new Set(rows.map(student => student.id));
    onSelectionChange(
      checked
        ? [...new Set([...selectedIds, ...visibleIds])]
        : selectedIds.filter(id => !visibleIds.has(id))
    );
  }
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface md:h-full md:min-h-0"
    >
      <header className="shrink-0 space-y-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <h3 className="font-medium">{title}</h3>
          <span className="text-primary">{students.length}명</span>
        </div>
        <SearchField
          compact
          label={`${title} 검색`}
          placeholder="이름 검색"
          value={query}
          onChange={setQuery}
        />
      </header>
      <label className="flex shrink-0 cursor-pointer items-center gap-3 border-b border-border bg-background px-4 py-3 text-sm text-muted">
        <SelectionCheckbox
          checked={allSelected}
          indeterminate={!allSelected && someSelected}
          disabled={!rows.length}
          onChange={event => toggleAll(event.target.checked)}
        />
        전체 선택
      </label>
      <div className="h-112 overflow-y-auto p-2 md:h-auto md:min-h-0 md:flex-1">
        {rows.map(student => (
          <label
            key={student.id}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-3 hover:bg-background"
          >
            <SelectionCheckbox
              checked={selectedIds.includes(student.id)}
              onChange={event =>
                onSelectionChange(
                  event.target.checked
                    ? [...selectedIds, student.id]
                    : selectedIds.filter(id => id !== student.id)
                )
              }
              aria-label={`${student.name} 선택`}
            />
            <span className="min-w-0 break-words text-sm font-medium">{student.name}</span>
          </label>
        ))}
        {!rows.length && (
          <p className="px-3 py-12 text-center text-sm text-muted">
            {keyword ? '검색 결과가 없습니다.' : '학생이 없습니다.'}
          </p>
        )}
      </div>
      <p className="shrink-0 border-t border-border px-4 py-3 text-xs text-muted">
        {selectedIds.length}명 선택
      </p>
    </section>
  );
}
