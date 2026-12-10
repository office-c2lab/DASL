import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import StatusToggle from '../../../components/forms/StatusToggle';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../hooks/useAdaptiveRowsPerPage';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import {
  filterManagementMissions,
  getOwnedManagementMissions,
  missionVisibility,
} from './missionManagementData';

const filterDefinitions = [{ key: 'category', label: '분야', all: '전체 분야' }];

export default function MissionManagementPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.missionListState;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const missions = useProfessorMissionsStore(state => state.missions);
  const setVisibility = useProfessorMissionsStore(state => state.setVisibility);
  const ownedMissions = getOwnedManagementMissions(missions, { role, account });
  const [scope, setScope] = useState(restored?.scope ?? 'all');
  const [filters, setFilters] = useState({ category: '', ...restored?.filters });
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const categories = [
    { key: 'all', label: '전체' },
    ...['public', 'private'].map(key => ({ key, label: missionVisibility[key].label })),
  ].map(category => ({
    ...category,
    label: `${category.label} ${ownedMissions.filter(mission => category.key === 'all' || mission.visibility === category.key).length}`,
  }));
  const filtered = filterManagementMissions(ownedMissions, { scope, ...filters, query });
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);
  const listState = { missionListState: { scope, filters, searchInput, query, page: currentPage } };

  function rememberList() {
    navigate(location.pathname, { replace: true, state: listState });
  }

  function reset() {
    setScope('all');
    setFilters({ category: '' });
    setSearchInput('');
    setQuery('');
    setPage(1);
  }

  function changeVisibility(missionId, isPublic) {
    try {
      setVisibility(missionId, isPublic);
    } catch (error) {
      toast.error(error.message || '공개 상태를 변경할 수 없습니다.');
    }
  }

  return (
    <section aria-label="미션 관리" className="space-y-6">
      <ListFilterBar
        categories={categories}
        activeCategory={scope}
        onCategoryChange={value => {
          setScope(value);
          setPage(1);
        }}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => {
          setQuery(value);
          setPage(1);
        }}
        onReset={reset}
        searchLabel="미션 검색"
        showSearchLabel={false}
        placeholder="미션명, 분야 검색"
        onAdd={() => {
          rememberList();
          navigate('/professor/missions/new', { state: listState });
        }}
        addLabel="미션 등록"
        filters={filterDefinitions.map(filter => (
          <CustomDropdown
            key={filter.key}
            ariaLabel={filter.label}
            value={filters[filter.key]}
            onChange={value => {
              setFilters(previous => ({ ...previous, [filter.key]: value }));
              setPage(1);
            }}
            options={[
              { value: '', label: filter.all },
              ...[...new Set(ownedMissions.map(mission => mission[filter.key]))].map(value => ({
                value,
                label: value,
              })),
            ]}
            className="w-full shrink-0 sm:w-36"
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
            전체 <span className="font-semibold text-primary">{filtered.length}</span>개
          </p>
          <span className="text-xs text-muted">페이지당 {rowsPerPage}개</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-250 table-fixed text-left text-sm">
            <caption className="sr-only">미션 목록</caption>
            <colgroup>
              {['52%', '16%', '16%', '16%'].map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-muted">
              <tr>
                {['미션명', '분야', '데이터셋', '공개 상태'].map(label => (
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
              {rows.map(mission => {
                const status = missionVisibility[mission.visibility];
                return (
                  <tr
                    key={mission.id}
                    data-table-row
                    className="cursor-pointer hover:bg-background"
                    onClick={event => {
                      if (event.target.closest('button, a, input')) return;
                      rememberList();
                      navigate(`/professor/missions/${encodeURIComponent(mission.id)}`, {
                        state: listState,
                      });
                    }}
                  >
                    <td className="break-words px-5 py-3 font-medium text-text">
                      <Link
                        to={`/professor/missions/${encodeURIComponent(mission.id)}`}
                        state={listState}
                        aria-label={`${mission.title} 상세 보기`}
                        className="hover:text-primary"
                        onClick={event => {
                          if (
                            event.button === 0 &&
                            !event.ctrlKey &&
                            !event.metaKey &&
                            !event.altKey &&
                            !event.shiftKey
                          )
                            rememberList();
                        }}
                      >
                        {mission.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3">{mission.category}</td>
                    <td className="px-5 py-3">
                      {Array.isArray(mission.datasetIds) ? (
                        <div className="space-y-1 text-xs">
                          <p>실습용 {mission.datasetIds.length}개</p>
                          <p className="text-muted">
                            연계용 {mission.linkageDatasetIds?.length ?? 0}개
                          </p>
                        </div>
                      ) : (
                        `${mission.datasetCount}개`
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <StatusToggle
                        checked={mission.visibility === 'public'}
                        disabled={mission.visibility === 'draft'}
                        showState={false}
                        label={`${mission.title} 공개 상태: ${status.label}`}
                        onChange={checked => changeVisibility(mission.id, checked)}
                      />
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-muted">
                    <BookOpen size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
                    검색 조건에 맞는 미션이 없습니다.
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
