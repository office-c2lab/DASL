import { useState } from 'react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { formatVersion } from './datasetData';

export default function DatasetPreview({ dataset, profiling = false }) {
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const version = dataset.versions.find(
    item => item.id === (selectedVersionId || dataset.currentVersionId)
  );
  if (!version)
    return (
      <p className="py-8 text-center text-sm text-muted">
        파일을 등록하면 데이터 미리보기와 프로파일링 결과를 확인할 수 있습니다.
      </p>
    );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CustomDropdown
          ariaLabel="확인할 버전"
          value={version.id}
          onChange={setSelectedVersionId}
          options={[...dataset.versions].reverse().map(item => ({
            value: item.id,
            label: `${formatVersion(item)}${item.id === dataset.currentVersionId ? ' · 현재 버전' : ''}`,
          }))}
          className="w-48"
        />
        <p className="text-sm text-muted">
          {version.rowCount.toLocaleString('ko-KR')}행 · {version.columnCount}열 ·{' '}
          {version.fileFormat}
        </p>
      </div>
      {!profiling && (
        <p className="text-xs text-muted">
          첫 {version.preview.length}행을 표시합니다. 긴 셀 값은 500자까지 표시합니다.
        </p>
      )}
      <div className="max-h-80 overflow-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {profiling ? '열별 프로파일링 결과' : '데이터 미리보기'}
          </caption>
          <thead className="sticky top-0 bg-background text-muted">
            <tr>
              {(profiling
                ? ['열 이름', '자료형', '결측값', '고유값', '최솟값', '최댓값', '평균']
                : version.columns
              ).map((label, index) => (
                <th
                  key={index}
                  scope="col"
                  className="border-b border-border px-4 py-3 font-medium whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {profiling
              ? version.profiles.map(column => (
                  <tr key={column.name}>
                    {[
                      column.name,
                      column.type,
                      `${column.missing} (${((column.missing / version.rowCount) * 100).toFixed(1)}%)`,
                      column.unique,
                      column.min ?? '—',
                      column.max ?? '—',
                      column.mean === null ? '—' : Number(column.mean.toFixed(3)),
                    ].map((value, index) => (
                      <td key={index} className="px-4 py-2.5 whitespace-nowrap">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))
              : version.preview.map((row, index) => (
                  <tr key={index}>
                    {row.map((value, column) => (
                      <td key={column} className="max-w-64 min-w-24 break-words px-4 py-2.5">
                        {value || <span className="text-disabled">빈 값</span>}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {profiling && (
        <p className="text-xs text-muted">
          전체 행을 기준으로 계산합니다. 숫자 열은 최솟값·최댓값·평균을 표시합니다.
        </p>
      )}
    </div>
  );
}
