import { useState } from 'react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import FixedPaginationBar from '../../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../../hooks/useAdaptiveRowsPerPage';
import SystemLogDetailDialog from './SystemLogDetailDialog';
import {
  filterSystemLogs,
  formatLogDate,
  logCategories,
  logResults,
  logRoles,
  systemLogs,
} from './systemLogData';

const initialFilters = { category: '', role: '', result: '', period: '', query: '' };

export default function SystemLogPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [searchInput, setSearchInput] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage({ maxRows: 10 });
  const filtered = filterSystemLogs(systemLogs, filters);
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const page = Math.min(currentPage, totalPages);
  const rows = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  function changeFilter(key, value) {
    setFilters(previous => ({ ...previous, [key]: value }));
    setCurrentPage(1);
  }

  return (
    <section aria-label="시스템 로그" className="space-y-6">
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => changeFilter('query', value)}
        onReset={() => {
          setFilters(initialFilters);
          setCurrentPage(1);
        }}
        searchLabel="시스템 로그 검색"
        showSearchLabel={false}
        placeholder="사용자, 작업 내용 검색"
        filters={[
          {
            key: 'category',
            label: '구분',
            options: logCategories.map(value => ({ value, label: value })),
          },
          { key: 'role', label: '역할', options: logRoles.map(value => ({ value, label: value })) },
          {
            key: 'result',
            label: '결과',
            options: Object.entries(logResults).map(([value, item]) => ({
              value,
              label: item.label,
            })),
          },
          {
            key: 'period',
            label: '기간',
            options: ['7', '30', '90'].map(value => ({ value, label: `최근 ${value}일` })),
          },
        ].map(filter => (
          <CustomDropdown
            key={filter.key}
            ariaLabel={`로그 ${filter.label}`}
            value={filters[filter.key]}
            options={[{ value: '', label: `전체 ${filter.label}` }, ...filter.options]}
            onChange={value => changeFilter(filter.key, value)}
            className="w-full shrink-0 sm:w-28"
          />
        ))}
      />
      <div
        ref={containerRef}
        className="overflow-hidden rounded-2xl border border-border bg-surface"
      >
        <div
          data-table-list-header
          className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 text-sm text-muted"
        >
          <p role="status">
            전체{' '}
            <span className="font-semibold text-primary">
              {filtered.length.toLocaleString('ko-KR')}
            </span>
            개
          </p>
          <p className="text-xs">페이지당 {rowsPerPage}개</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 text-left text-sm">
            <caption className="sr-only">시스템 로그 목록</caption>
            <thead className="bg-background text-muted">
              <tr>
                {['발생 일시', '사용자', '역할', '구분', '작업 내용', '결과'].map(label => (
                  <th
                    key={label}
                    scope="col"
                    className="border-b border-border px-5 py-3 font-medium whitespace-nowrap"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(record => (
                <tr
                  key={record.id}
                  data-table-row
                  onClick={() => setSelected(record)}
                  className="cursor-pointer hover:bg-background"
                >
                  <td className="px-5 py-3 text-xs whitespace-nowrap tabular-nums">
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        setSelected(record);
                      }}
                      aria-label={`${record.id} 로그 상세 보기`}
                      className="cursor-pointer text-left hover:text-primary"
                    >
                      {formatLogDate(record.occurredAt)}
                    </button>
                  </td>
                  <td className="px-5 py-3">{record.username}</td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    {record.role === '시스템' ? '—' : record.role}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">{record.category}</td>
                  <td className="px-5 py-3 whitespace-nowrap">{record.action}</td>
                  <td
                    className={`px-5 py-3 whitespace-nowrap ${logResults[record.result].className}`}
                  >
                    {logResults[record.result].label}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-muted">
                    검색 조건에 맞는 로그가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <FixedPaginationBar
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        reserveHeight={reserveHeight}
      />
      {selected && <SystemLogDetailDialog record={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
