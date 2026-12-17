import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import { useMissions } from '../../../hooks/useMissions';
import MissionQueryState from './MissionQueryState';
import { filterManagementMissions, missionVisibility } from './missionManagementData';
import {
  getMissionListNavigationState,
  professorMissionListPath,
} from '../../../routes/professorMissionNavigation';
import MissionManagementTable from './MissionManagementTable';
import ProfessorMissionManagementLayout from '../../../layout/ProfessorMissionManagementLayout';

const rowsPerPage = 10;

export default function MissionManagementPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = getMissionListNavigationState(location.state).missionListState;
  const missionQuery = useMissions();
  const missions = missionQuery.data ?? [];
  const [scope, setScope] = useState(restored?.scope ?? 'all');
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const filtered = filterManagementMissions(missions, { scope, query });
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const rows = filtered
    .slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
    .map(mission => ({ mission, datasetCount: mission.datasetCount }));
  const listState = { missionListState: { scope, searchInput, query, page: currentPage } };
  const categories = ['all', 'public', 'private'];
  function rememberList() {
    navigate(professorMissionListPath, { replace: true, state: listState });
  }
  function reset() {
    setScope('all');
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  function changeScope(value) {
    setScope(value);
    setPage(1);
  }
  return (
    <ProfessorMissionManagementLayout>
      <section aria-label="미션 관리" className="space-y-6">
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
          placeholder="미션명 검색"
          onAdd={() => {
            rememberList();
            navigate(`${professorMissionListPath}/new`, { state: listState });
          }}
          addLabel="미션 등록"
          filters={
            <>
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
        {missionQuery.isPending || missionQuery.isError ? (
          <MissionQueryState query={missionQuery} />
        ) : (
          <>
            <MissionManagementTable
              rows={rows}
              total={filtered.length}
              hasMissions={missions.length > 0}
              listState={listState}
              onRemember={rememberList}
            />
            <FixedPaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </ProfessorMissionManagementLayout>
  );
}
