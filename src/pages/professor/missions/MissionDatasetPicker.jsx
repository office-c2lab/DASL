import { useState } from 'react';
import { Database } from 'lucide-react';
import SearchField from '../../../components/filters/SearchField';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';

export default function MissionDatasetPicker({
  datasets,
  selectedIds,
  onChange,
  disabled,
  label = '활용 데이터셋',
}) {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  const missingIds = selectedIds.filter(id => !datasets.some(dataset => dataset.id === id));
  const filtered = datasets.filter(dataset =>
    [dataset.name, dataset.source].some(value =>
      String(value ?? '')
        .toLocaleLowerCase('ko-KR')
        .includes(keyword)
    )
  );
  return (
    <div
      className="space-y-3"
      onKeyDown={event => {
        if (event.key === 'Enter' && event.target.type === 'search') event.preventDefault();
      }}
    >
      <div className="flex flex-wrap items-center gap-4">
        <SearchField
          label={`${label} 검색`}
          value={query}
          onChange={setQuery}
          placeholder="데이터셋 이름, 출처 검색"
          disabled={disabled}
          compact
        />
      </div>
      <div className="max-h-72 overflow-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-100 text-left text-sm">
          <caption className="sr-only">{label} 선택</caption>
          <thead className="sticky top-0 z-10 bg-background text-muted">
            <tr>
              {['선택', '데이터셋 이름'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-4 py-3 font-medium"
                >
                  {label}
                  {label === '데이터셋 이름' && (
                    <span role="status" className="float-right ml-3 text-sm font-normal text-muted">
                      선택 <span className="font-semibold text-primary">{selectedIds.length}</span>
                      개
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map(dataset => {
              const checked = selectedIds.includes(dataset.id);
              return (
                <tr key={dataset.id} className={checked ? 'bg-soft-blue' : 'hover:bg-background'}>
                  <td className="w-16 px-4 py-3">
                    <SelectionCheckbox
                      checked={checked}
                      disabled={disabled}
                      aria-label={`${dataset.name} ${label} 선택`}
                      onChange={() =>
                        onChange(
                          checked
                            ? selectedIds.filter(id => id !== dataset.id)
                            : [...selectedIds, dataset.id]
                        )
                      }
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-text">
                    {dataset.name}
                    {!dataset.active && (
                      <p className="mt-1 text-xs font-normal text-muted">비활성</p>
                    )}
                  </td>
                </tr>
              );
            })}
            {missingIds.map(id => (
              <tr key={id} className="bg-soft-blue">
                <td className="px-4 py-3">
                  <SelectionCheckbox
                    checked
                    disabled={disabled}
                    aria-label={`사용할 수 없는 기존 ${label} 선택 해제`}
                    onChange={() => onChange(selectedIds.filter(selected => selected !== id))}
                  />
                </td>
                <td colSpan={1} className="px-4 py-3 text-xs text-muted">
                  사용할 수 없는 기존 데이터셋
                </td>
              </tr>
            ))}
            {!filtered.length && !missingIds.length && (
              <tr>
                <td colSpan={2} className="px-4 py-10 text-center text-muted">
                  <Database size={24} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
                  {datasets.length
                    ? '검색 조건에 맞는 데이터셋이 없습니다.'
                    : '선택할 수 있는 활성 데이터셋이 없습니다.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
