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
import { useMissionAssignmentsStore } from '../../../stores/useMissionAssignmentsStore';
import { getMissionAssignmentContext } from '../students/assignments/missionAssignments';
import {
  filterManagementMissions,
  getOwnedManagementMissions,
  missionVisibility,
} from './missionManagementData';

const filterDefinitions = [{ key: 'category', label: '분야', all: '전체 분야' }];

export default function MissionManagementPage({ assignmentMode = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const stateKey = assignmentMode ? 'assignmentListState' : 'missionListState';
  const restored = location.state?.[stateKey];
  const listPath = assignmentMode ? '/professor/students/assignments' : '/professor/missions';
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const missions = useProfessorMissionsStore(state => state.missions);
  const setVisibility = useProfessorMissionsStore(state => state.setVisibility);
  const assignmentData = useMissionAssignmentsStore(state => state.data);
  const ownedMissions = getOwnedManagementMissions(missions, { role, account });
  const assignmentCounts = new Map(
    ownedMissions.map(mission => [
      mission.id,
      getMissionAssignmentContext(assignmentData, { role, account }, mission.id)?.assignedIds
        .length ?? 0,
    ])
  );
  const [scope, setScope] = useState(restored?.scope ?? 'all');
  const [filters, setFilters] = useState({ category: '', ...restored?.filters });
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const filtered = filterManagementMissions(ownedMissions, {
    scope: assignmentMode ? 'all' : scope,
    ...filters,
    query,
  }).filter(
    mission =>
      !assignmentMode ||
      scope === 'all' ||
      (scope === 'assigned'
        ? assignmentCounts.get(mission.id) > 0
        : assignmentCounts.get(mission.id) === 0)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);
  const listState = { [stateKey]: { scope, filters, searchInput, query, page: currentPage } };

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
    <section aria-label={assignmentMode ? '미션 배정' : '미션 관리'} className="space-y-6">
      <ListFilterBar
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
        onAdd={
          assignmentMode
            ? undefined
            : () => {
                rememberList();
                navigate('/professor/missions/new', { state: listState });
              }
        }
        addLabel="미션 등록"
        filters={
          <>
            {filterDefinitions.map(filter => (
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
            <CustomDropdown
              ariaLabel={assignmentMode ? '배정 상태' : '공개 상태'}
              value={scope}
              onChange={value => {
                setScope(value);
                setPage(1);
              }}
              options={
                assignmentMode
                  ? [
                      { value: 'all', label: '전체 배정 상태' },
                      { value: 'assigned', label: '배정됨' },
                      { value: 'unassigned', label: '미배정' },
                    ]
                  : [
                      { value: 'all', label: '전체 공개 상태' },
                      ...['public', 'private'].map(value => ({
                        value,
                        label: missionVisibility[value].label,
                      })),
                    ]
              }
              className="w-full shrink-0 sm:w-40"
            />
          </>
        }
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
              {(assignmentMode
                ? ['44%', '14%', '14%', '14%', '14%']
                : ['52%', '16%', '16%', '16%']
              ).map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-muted">
              <tr>
                {[
                  '미션명',
                  '분야',
                  '데이터셋',
                  '공개 상태',
                  ...(assignmentMode ? ['배정 학생 수'] : []),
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
                      navigate(`${listPath}/${encodeURIComponent(mission.id)}`, {
                        state: listState,
                      });
                    }}
                  >
                    <td className="break-words px-5 py-3 font-medium text-text">
                      <Link
                        to={`${listPath}/${encodeURIComponent(mission.id)}`}
                        state={listState}
                        aria-label={`${mission.title} ${assignmentMode ? '배정 관리' : '상세 보기'}`}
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
                    {assignmentMode && (
                      <td
                        className={`px-5 py-3 ${assignmentCounts.get(mission.id) > 0 ? 'text-primary' : 'text-muted'}`}
                      >
                        {assignmentCounts.get(mission.id)}명
                      </td>
                    )}
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={assignmentMode ? 5 : 4} className="py-16 text-center text-muted">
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
