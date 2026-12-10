import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Database } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import StatusToggle from '../../../components/forms/StatusToggle';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../hooks/useAdaptiveRowsPerPage';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { datasetCategories, datasetTypes, filterDatasets, formatDatasetDate } from './datasetData';
import useDatasetAccess from '../../../hooks/useDatasetAccess';
import { canManageDataset, canViewDataset, ownsDataset } from './datasetAccess';
import { getDatasetInstitutions } from './datasetInstitutions';
import { datasetPurposes, getDatasetPurpose } from './datasetPurpose';

export default function DatasetManagementPage() {
  const { actor, basePath, isProfessor } = useDatasetAccess();
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.datasetListState;
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const datasets = useDatasetsStore(state => state.datasets);
  const toggleDataset = useDatasetsStore(state => state.toggleDataset);
  const [filters, setFilters] = useState({
    category: '',
    source: '',
    type: '',
    status: '',
    ...restored?.filters,
  });
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const [scope, setScope] = useState(restored?.scope ?? 'all');
  const [purpose, setPurpose] = useState(restored?.purpose ?? 'all');
  const listState = { datasetListState: { filters, searchInput, query, page, scope, purpose } };
  function rememberList() {
    navigate(location.pathname, { replace: true, state: listState });
  }
  function openDetails(dataset) {
    rememberList();
    navigate(`${basePath}/${encodeURIComponent(dataset.id)}`, { state: listState });
  }
  const accessibleDatasets = datasets.filter(dataset => canViewDataset(dataset, actor));
  const institutions = getDatasetInstitutions(accessibleDatasets);
  const visibleDatasets = accessibleDatasets.filter(
    dataset =>
      !isProfessor ||
      scope === 'all' ||
      (scope === 'public' ? dataset.scope === 'public' : ownsDataset(dataset, actor))
  );
  const filtered = filterDatasets(visibleDatasets, {
    ...filters,
    query,
    purpose: purpose === 'all' ? '' : purpose,
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  function changeFilter(key, value) {
    setFilters(previous => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function reset() {
    setScope('all');
    setPurpose('all');
    setFilters({ category: '', source: '', type: '', status: '' });
    setSearchInput('');
    setQuery('');
    setPage(1);
  }

  return (
    <section aria-label="데이터셋 관리" className="space-y-6">
      <ListFilterBar
        categories={[
          { key: 'all', label: `전체 ${visibleDatasets.length}` },
          ...Object.entries(datasetPurposes).map(([key, label]) => ({
            key,
            label: `${label} ${visibleDatasets.filter(dataset => getDatasetPurpose(dataset) === key).length}`,
          })),
        ]}
        activeCategory={purpose}
        onCategoryChange={value => {
          setPurpose(value);
          setPage(1);
        }}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => {
          setQuery(value);
          setPage(1);
        }}
        onReset={reset}
        searchLabel="데이터셋 검색"
        showSearchLabel={false}
        placeholder="이름, 출처, 등록자 검색"
        onAdd={() => {
          rememberList();
          navigate(`${basePath}/new`, { state: listState });
        }}
        addLabel="데이터셋 등록"
        filters={[
          ...(isProfessor
            ? [
                {
                  key: 'scope',
                  label: '소유 범위',
                  all: '전체 범위',
                  options: [
                    { value: 'public', label: '공용 데이터셋' },
                    { value: 'mine', label: '내 데이터셋' },
                  ],
                },
              ]
            : []),
          {
            key: 'category',
            label: '분야',
            all: '전체 분야',
            options: datasetCategories.map(value => ({ value, label: value })),
          },
          {
            key: 'source',
            label: '출처 기관',
            all: '전체 기관',
            options: institutions.map(value => ({ value, label: value })),
          },
          {
            key: 'type',
            label: '유형',
            all: '전체 유형',
            options: datasetTypes.map(value => ({ value, label: value })),
          },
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
            value={filter.key === 'scope' ? (scope === 'all' ? '' : scope) : filters[filter.key]}
            onChange={value => {
              if (filter.key === 'scope') {
                setScope(value || 'all');
                setPage(1);
              } else changeFilter(filter.key, value);
            }}
            options={[{ value: '', label: filter.all }, ...filter.options]}
            className={
              filter.key === 'source' ? 'w-full shrink-0 sm:w-40' : 'w-full shrink-0 sm:w-28'
            }
            menuClassName={filter.key === 'source' ? 'sm:w-64' : ''}
          />
        ))}
      />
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
          <span className="text-xs text-muted">페이지당 {rowsPerPage}개</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-300 table-fixed text-left text-sm">
            <caption className="sr-only">데이터셋 목록</caption>
            <colgroup>
              {['24%', '12%', '8%', '16%', '9%', '11%', '7%', '13%'].map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-muted">
              <tr>
                {[
                  '데이터셋 이름',
                  '용도',
                  '분야',
                  '데이터 유형',
                  '파일 형식',
                  '등록자',
                  '상태',
                  '등록일',
                ].map(label => (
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
                      to={`${basePath}/${encodeURIComponent(dataset.id)}`}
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
                  <td className="px-5 py-2.5 text-xs text-muted">
                    {datasetPurposes[getDatasetPurpose(dataset)]}
                  </td>
                  <td className="px-5 py-2.5">{dataset.category}</td>
                  <td className="px-5 py-2.5">{dataset.type}</td>
                  <td className="px-5 py-2.5">{dataset.fileFormat || '미등록'}</td>
                  <td className="break-words px-5 py-2.5">{dataset.registeredBy}</td>
                  <td className="px-5 py-2.5">
                    <StatusToggle
                      checked={dataset.active}
                      disabled={!canManageDataset(dataset, actor)}
                      showState={false}
                      label={`${dataset.name} 활성 상태`}
                      onChange={() => {
                        try {
                          toggleDataset(dataset.id);
                          toast.success('데이터셋 상태가 변경되었습니다.');
                        } catch (error) {
                          toast.error(error.message);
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
                  <td colSpan={8} className="py-16 text-center text-muted">
                    <Database size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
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
    </section>
  );
}
