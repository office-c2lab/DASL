import { useState } from 'react';
import { Database } from 'lucide-react';
import SearchField from '../../../components/filters/SearchField';
import SelectionCheckbox from '../../../components/forms/SelectionCheckbox';
import { formatVersion } from '../../admin/datasets/datasetData';

export default function MissionDatasetPicker({
  datasets,
  selectedIds,
  onChange,
  disabled,
  label = '활용 데이터셋',
}) {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  const filtered = datasets.filter(dataset =>
    [dataset.name, dataset.source, dataset.category].some(value =>
      String(value ?? '')
        .toLocaleLowerCase('ko-KR')
        .includes(keyword)
    )
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <SearchField
          label={`${label} 검색`}
          value={query}
          onChange={setQuery}
          placeholder="데이터셋 이름, 분야, 출처 검색"
          disabled={disabled}
        />
        <p role="status" className="text-sm text-muted">
          선택 <span className="font-semibold text-primary">{selectedIds.length}</span>개
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-150 text-left text-sm">
          <caption className="sr-only">{label} 선택</caption>
          <thead className="bg-background text-muted">
            <tr>
              {['선택', '데이터셋 이름', '분야', '출처', '버전'].map(label => (
                <th
                  key={label}
                  scope="col"
                  className="border-b border-border px-4 py-3 font-medium"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map(dataset => {
              const checked = selectedIds.includes(dataset.id);
              const current = dataset.versions.find(
                version => version.id === dataset.currentVersionId
              );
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
                  <td className="px-4 py-3 font-medium text-text">{dataset.name}</td>
                  <td className="px-4 py-3 text-muted">{dataset.category}</td>
                  <td className="px-4 py-3 text-muted">{dataset.source}</td>
                  <td className="px-4 py-3 text-muted">{formatVersion(current)}</td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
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
