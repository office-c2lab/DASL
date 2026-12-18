import useDatasetTable from '../../../hooks/useDatasetTable';
import { profileTable } from './datasetFile';
import { lazy, Suspense, useMemo, useState } from 'react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { useDatasetPreview } from '../../../hooks/useDatasets';
import DatasetQueryState from './components/DatasetQueryState';

const DistributionChart = lazy(() => import('../../../components/charts/DistributionChart'));
const cardClass = 'min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5';

const number = value =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('ko-KR', { maximumFractionDigits: 3 });
const statistic = value =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('ko-KR', { maximumSignificantDigits: 6 });

export function DatasetApiPreview({ datasetId }) {
  const query = useDatasetPreview(datasetId);
  if (query.isPending || query.isError) return <DatasetQueryState query={query} />;
  if (!query.data.columns.length)
    return <p className="py-8 text-center text-sm text-muted">미리보기할 데이터가 없습니다.</p>;
  return (
    <DatasetPreviewContent version={{ columns: query.data.columns, preview: query.data.rows }} />
  );
}

function Distribution({ profiles }) {
  const [columnName, setColumnName] = useState('');
  const available = profiles.filter(column => column.distribution?.length);
  const selected =
    available.find(column => column.name === columnName) ||
    available.find(column => ['정수', '실수', '숫자'].includes(column.type)) ||
    available[0];
  if (!selected)
    return (
      <p className="text-sm text-muted">
        분포 정보를 확인할 수 없습니다. 등록된 원본 파일을 확인해 주세요.
      </p>
    );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{selected.name} 분포</h2>
        <CustomDropdown
          ariaLabel="분포를 확인할 컬럼"
          value={selected.name}
          onChange={setColumnName}
          options={available.map(column => column.name)}
          className="w-full sm:w-52"
        />
      </div>
      <Suspense
        fallback={
          <div role="status" className="flex h-72 items-center justify-center text-sm text-muted">
            차트를 불러오는 중입니다.
          </div>
        }
      >
        <DistributionChart data={selected.distribution} label={selected.name} />
      </Suspense>
    </div>
  );
}

export default function DatasetPreview({ dataset, profiling = false }) {
  const version = dataset.versions.find(item => item.id === dataset.currentVersionId);
  if (!version)
    return (
      <p className={`${profiling ? cardClass : ''} py-8 text-center text-sm text-muted`}>
        파일을 등록하면 데이터 미리보기와 프로파일링 결과를 확인할 수 있습니다.
      </p>
    );
  const props = { dataset, version, profiling };
  return profiling ? <DatasetProfilingContent {...props} /> : <DatasetPreviewContent {...props} />;
}

function DatasetProfilingContent({ dataset, version, ...props }) {
  const sourceDataset = useMemo(
    () => ({ ...dataset, currentVersionId: version.id }),
    [dataset, version.id]
  );
  const source = useDatasetTable(sourceDataset);
  const computed = useMemo(
    () => (source.table ? profileTable(source.table) : null),
    [source.table]
  );
  if (source.loading || source.error)
    return (
      <div className={`${cardClass} space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">데이터 품질 요약</h2>
        </div>
        {source.loading ? (
          <p role="status" className="text-sm text-muted">
            원본 데이터의 프로파일링 결과를 불러오는 중입니다.
          </p>
        ) : (
          <>
            <p role="alert" className="text-sm text-text">
              {source.error}
            </p>
            <button
              type="button"
              onClick={source.retry}
              className="cursor-pointer text-sm font-medium text-primary"
            >
              다시 불러오기
            </button>
          </>
        )}
      </div>
    );
  return (
    <DatasetPreviewContent dataset={dataset} version={{ ...version, ...computed }} {...props} />
  );
}

export function DatasetPreviewContent({ version, profiling }) {
  const profiles = version.profiles || [];
  const previewSummary = `${version.rowCount == null ? `상위 ${version.preview.length}행 미리보기 · 최대 50행` : `총 ${number(version.rowCount)}행 중 ${version.preview.length}행 미리보기`} · 긴 셀 값은 500자까지 표시합니다.`;
  return (
    <div className="space-y-5">
      <div className={profiling ? `${cardClass} space-y-5` : 'space-y-5'}>
        <div className="flex min-w-0 items-center gap-3">
          <h2 className={`shrink-0 whitespace-nowrap font-semibold ${profiling ? 'flex-1' : ''}`}>
            {profiling ? '데이터 품질 요약' : '데이터 미리보기'}
          </h2>
          {!profiling && (
            <p className="min-w-0 flex-1 text-xs leading-5 break-keep text-muted">
              {previewSummary}
            </p>
          )}
        </div>
        {profiling && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['결측값', `${number(profiles.reduce((sum, column) => sum + column.missing, 0))}개`],
              [
                '중복 행',
                version.duplicateRows === undefined
                  ? '미분석'
                  : `${number(version.duplicateRows)}개`,
              ],
              [
                '데이터 유형',
                `${new Set(profiles.filter(column => column.type !== '값 없음').map(column => column.type)).size}종`,
              ],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl bg-background p-4">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-3 text-xl font-semibold text-text tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        )}
        <div className="max-h-96 overflow-auto">
          <table className="dataset-table w-full text-left text-sm">
            <caption className="sr-only">
              {profiling ? '컬럼별 프로파일링 결과' : '데이터 미리보기'}
            </caption>
            <thead className="sticky top-0 z-10 bg-background text-xs text-muted">
              <tr>
                {(profiling
                  ? ['컬럼명', '유형', '결측값', '중복값', '고유값', '최솟값', '최댓값', '평균']
                  : version.columns
                ).map((label, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="border-b border-border px-3 py-3 font-medium whitespace-nowrap first:pl-0"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!profiling && !version.preview.length && (
                <tr>
                  <td colSpan={version.columns.length} className="py-8 text-center text-muted">
                    표시할 데이터 행이 없습니다.
                  </td>
                </tr>
              )}
              {profiling
                ? profiles.map(column => (
                    <tr key={column.name}>
                      {[
                        column.name,
                        column.typeLabel ?? column.type,
                        `${number(column.missing)} (${((column.missing / version.rowCount) * 100).toFixed(1)}%)`,
                        column.duplicates === undefined ? '미분석' : number(column.duplicates),
                        number(column.unique),
                        statistic(column.min),
                        statistic(column.max),
                        statistic(column.mean),
                      ].map((value, index) => (
                        <td key={index} className="px-3 py-2.5 whitespace-nowrap first:pl-0">
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))
                : version.preview.map((row, index) => (
                    <tr key={index}>
                      {row.map((value, column) => (
                        <td
                          key={column}
                          className="max-w-64 min-w-24 whitespace-pre-wrap break-words px-3 py-2.5 first:pl-0"
                        >
                          {value == null || value === '' ? (
                            <span className="text-disabled">빈 값</span>
                          ) : (
                            value
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        {profiling && (
          <p className="text-xs text-muted">
            전체 행을 기준으로 계산합니다. 중복값은 결측값을 제외하고 최초 값 이후 반복된
            개수입니다.
          </p>
        )}
      </div>
      {profiling && (
        <div className={cardClass}>
          <Distribution key={version.id} profiles={profiles} />
        </div>
      )}
    </div>
  );
}
