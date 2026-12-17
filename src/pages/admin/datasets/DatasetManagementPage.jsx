import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Database } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import StatusToggle from '../../../components/forms/StatusToggle';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../hooks/useAdaptiveRowsPerPage';
import {
  useDatasets,
  useToggleDatasetStatus,
  useDatasetMutationPending,
} from '../../../hooks/useDatasets';
import { filterDatasets, formatDatasetDate } from './datasetData';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import DatasetQueryState from './components/DatasetQueryState';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';

export default function DatasetManagementPage() {
  const { listPath } = useDatasetAccess();
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.datasetListState;
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const datasetQuery = useDatasets();
  const datasets = datasetQuery.data ?? [];
  const { mutateAsync: toggleDataset } = useToggleDatasetStatus();
  const mutating = useDatasetMutationPending();
  const [filters, setFilters] = useState({
    status: restored?.filters?.status ?? '',
  });
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const listState = { datasetListState: { filters, searchInput, query, page } };
  function rememberList() {
    navigate(location.pathname, { replace: true, state: listState });
  }
  function openDetails(dataset) {
    rememberList();
    navigate(`${listPath}/${encodeURIComponent(dataset.id)}`, { state: listState });
  }
  const filtered = filterDatasets(datasets, {
    ...filters,
    query,
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  function changeFilter(key, value) {
    setFilters(previous => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function reset() {
    setFilters({ status: '' });
    setSearchInput('');
    setQuery('');
    setPage(1);
  }

  return (
    <section aria-label="데이터셋 관리" className="space-y-6">
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => {
          setQuery(value);
          setPage(1);
        }}
        onReset={reset}
        searchLabel="데이터셋 검색"
        showSearchLabel={false}
        placeholder="이름, 등록자 검색"
        onAdd={() => {
          rememberList();
          navigate(`${listPath}/new`, { state: listState });
        }}
        addLabel="데이터셋 등록"
        filters={[
          {
            key: 'status',
            label: '상태',
            all: '전체 상태',
            options: [
              { value: 'active', label: '활성' },
              { value: 'inactive', label: '비활성' },
            ],
          },
        ].map(filter => (
          <CustomDropdown
            key={filter.key}
            ariaLabel={filter.label}
            value={filters[filter.key]}
            onChange={value => changeFilter(filter.key, value)}
            options={[{ value: '', label: filter.all }, ...filter.options]}
            className="w-full shrink-0 sm:w-28"
          />
        ))}
      />
      {datasetQuery.isPending || datasetQuery.isError ? (
        <DatasetQueryState query={datasetQuery} />
      ) : (
        <>
          <div
            ref={containerRef}
            className="overflow-hidden rounded-2xl border border-border bg-surface"
          >
            <div
              data-table-list-header
              className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"
            >
              <p role="status" className="text-sm text-muted">
                전체{' '}
                <span className="font-semibold text-primary">
                  {filtered.length.toLocaleString('ko-KR')}
                </span>
                개
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-250 table-fixed text-left text-sm">
                <caption className="sr-only">데이터셋 목록</caption>
                <colgroup>
                  {['61%', '15%', '10%', '14%'].map((width, index) => (
                    <col key={index} style={{ width }} />
                  ))}
                </colgroup>
                <thead className="bg-background text-muted">
                  <tr>
                    {['데이터셋 이름', '등록자', '상태', '등록일'].map(label => (
                      <th
                        key={label}
                        scope="col"
                        className="border-b border-border px-5 py-3 font-medium"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(dataset => (
                    <tr
                      key={dataset.id}
                      data-table-row
                      onClick={event => {
                        if (!event.target.closest('button, a')) openDetails(dataset);
                      }}
                      className="cursor-pointer hover:bg-background"
                    >
                      <td className="break-words px-5 py-2.5 font-medium text-text">
                        <Link
                          to={`${listPath}/${encodeURIComponent(dataset.id)}`}
                          state={listState}
                          onClick={event => {
                            if (
                              !event.ctrlKey &&
                              !event.metaKey &&
                              !event.altKey &&
                              !event.shiftKey &&
                              event.button === 0
                            )
                              rememberList();
                          }}
                          aria-label={`${dataset.name} 상세 보기`}
                          className="cursor-pointer text-left text-text hover:text-primary"
                        >
                          {dataset.name}
                        </Link>
                      </td>
                      <td className="break-words px-5 py-2.5">{dataset.registeredBy}</td>
                      <td className="px-5 py-2.5">
                        <StatusToggle
                          checked={dataset.active}
                          disabled={mutating}
                          showState={false}
                          label={`${dataset.name} 활성 상태`}
                          onChange={async () => {
                            try {
                              await toggleDataset(dataset.id);
                              toast.success('데이터셋 상태가 변경되었습니다.');
                            } catch (error) {
                              toast.error(getApiErrorMessage(error, '상태를 변경하지 못했습니다.'));
                            }
                          }}
                        />
                      </td>
                      <td className="px-5 py-2.5 text-xs whitespace-nowrap">
                        {formatDatasetDate(dataset.createdAt)}
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td colSpan={4} className="py-16 text-center text-muted">
                        <Database
                          size={28}
                          className="mx-auto mb-3 text-disabled"
                          aria-hidden="true"
                        />
                        검색 조건에 맞는 데이터셋이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <FixedPaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            reserveHeight={reserveHeight}
          />
        </>
      )}
    </section>
  );
}
