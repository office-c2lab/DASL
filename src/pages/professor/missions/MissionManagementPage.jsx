import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { useMissionAssignmentsStore } from '../../../stores/useMissionAssignmentsStore';
import { getMissionAssignmentContext } from '../students/assignments/missionAssignments';
import {
  filterManagementMissions,
  getOwnedManagementMissions,
  missionVisibility,
} from './missionManagementData';
import { getProfessorMissionDetail } from './missionDetailData';
import {
  getMissionListNavigationState,
  professorMissionListPath,
} from '../../../routes/professorMissionNavigation';
import MissionManagementCard from './MissionManagementCard';

const cardsPerPage = 6;

export default function MissionManagementPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = getMissionListNavigationState(location.state).missionListState;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const missions = useProfessorMissionsStore(state => state.missions);
  const assignmentData = useMissionAssignmentsStore(state => state.data);
  const actor = { role, account };
  const ownedMissions = getOwnedManagementMissions(missions, actor);
  const [scope, setScope] = useState(restored?.scope ?? 'all');
  const [filters, setFilters] = useState({ category: '', ...restored?.filters });
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const filtered = filterManagementMissions(ownedMissions, { scope, ...filters, query });
  const totalPages = Math.max(1, Math.ceil(filtered.length / cardsPerPage));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const rows = filtered.slice((currentPage - 1) * cardsPerPage, currentPage * cardsPerPage);
  const listState = { missionListState: { scope, filters, searchInput, query, page: currentPage } };
  const categories = ['all', 'public', 'private'];
  function rememberList() {
    navigate(professorMissionListPath, { replace: true, state: listState });
  }
  function reset() {
    setScope('all');
    setFilters({ category: '' });
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  function changeScope(value) {
    setScope(value);
    setPage(1);
  }
  return (
    <section aria-label="미션 관리" className="space-y-6">
      <ListFilterBar
        categories={categories.map(key => ({
          key,
          label: `${key === 'all' ? '전체' : missionVisibility[key].label} ${ownedMissions.filter(mission => key === 'all' || mission.visibility === key).length}`,
        }))}
        activeCategory={scope}
        onCategoryChange={changeScope}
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
          navigate(`${professorMissionListPath}/new`, { state: listState });
        }}
        addLabel="미션 등록"
        filters={
          <>
            <CustomDropdown
              ariaLabel="분야"
              value={filters.category}
              onChange={value => {
                setFilters({ category: value });
                setPage(1);
              }}
              options={[
                { value: '', label: '전체 분야' },
                ...[...new Set(ownedMissions.map(mission => mission.category).filter(Boolean))].map(
                  value => ({ value, label: value })
                ),
              ]}
              className="w-full shrink-0 sm:w-36"
            />
            <CustomDropdown
              ariaLabel="공개 상태"
              value={scope}
              onChange={changeScope}
              options={categories.map(value => ({
                value,
                label: value === 'all' ? '전체 공개 상태' : missionVisibility[value].label,
              }))}
              className="w-full shrink-0 sm:w-40"
            />
          </>
        }
      />
      <p role="status" className="sr-only">
        조회 결과 {filtered.length}개
      </p>
      {rows.length ? (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
          {rows.map(mission => {
            const detail = getProfessorMissionDetail(
              missions,
              mission.id,
              assignmentData.datasets,
              actor
            );
            const assignedCount =
              getMissionAssignmentContext(assignmentData, actor, mission.id)?.assignedIds.length ??
              0;
            return (
              <MissionManagementCard
                key={mission.id}
                mission={mission}
                description={detail?.description ?? mission.description}
                datasetCount={
                  mission.datasetIds?.length ?? detail?.datasets.length ?? mission.datasetCount ?? 0
                }
                assignedCount={assignedCount}
                listState={listState}
                onRemember={rememberList}
              />
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-muted">
          <BookOpen size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
          {ownedMissions.length ? '검색 조건에 맞는 미션이 없습니다.' : '등록된 미션이 없습니다.'}
        </div>
      )}
      <FixedPaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </section>
  );
}
