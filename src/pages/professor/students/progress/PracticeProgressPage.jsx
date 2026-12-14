import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import FixedPaginationBar from '../../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../../hooks/useAdaptiveRowsPerPage';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';
import { useStudentMissionStore } from '../../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../../stores/useStudentAnalysisStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { getMissionPracticeState } from '../../../student/missions/shared/missionProgress';
import { getMissionDatasets } from '../../../student/missions/dataset/studentMissionDatasetData';
import { missionStatuses } from '../../../student/missions/shared/studentMissionData';
import { paginateUsers } from '../../../admin/users/userList';
import { getProfessorPracticeRows, filterProfessorPracticeRows } from './practiceProgress';
import PracticeProgressBar from './PracticeProgressBar';
import {
  getPracticeListLabel,
  getProfessorPracticePath,
} from '../../../../routes/professorPracticeNavigation';

export default function PracticeProgressPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.practiceListState;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const [status, setStatus] = useState(restored?.status ?? 'all');
  const [missionId, setMissionId] = useState(restored?.missionId ?? '');
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const allRows = getProfessorPracticeRows(data, { role, account }, (mission, student) => {
    const datasets = Array.isArray(mission.datasetIds)
      ? data.datasets.filter(dataset => dataset.active && mission.datasetIds.includes(dataset.id))
      : getMissionDatasets(mission.id, data.datasets, student.id, missionState.studentDatasets);
    return getMissionPracticeState(
      { ...mission, status: 'notStarted' },
      student.id,
      datasets,
      missionState,
      analysisState,
      { submissions }
    );
  });
  const missions = [...new Map(allRows.map(row => [row.mission.id, row.mission])).values()];
  const filtered = filterProfessorPracticeRows(allRows, { status, missionId, query });
  const { rows, currentPage, totalPages } = paginateUsers(filtered, page, rowsPerPage);
  const listState = {
    practiceListState: { status, missionId, searchInput, query, page: currentPage },
  };
  function rememberList() {
    navigate(location.pathname, { replace: true, state: listState });
  }
  function reset() {
    setStatus('all');
    setMissionId('');
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  return (
    <section aria-label={getPracticeListLabel(role)} className="space-y-6">
      <ListFilterBar
        categories={[
          { key: 'all', label: '전체' },
          ...Object.entries(missionStatuses).map(([key, config]) => ({ key, label: config.label })),
        ]}
        activeCategory={status}
        onCategoryChange={value => {
          setStatus(value);
          setPage(1);
        }}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => {
          setQuery(value);
          setPage(1);
        }}
        onReset={reset}
        searchLabel="실습 학생 검색"
        showSearchLabel={false}
        placeholder="이름, 아이디 검색"
        filters={
          <CustomDropdown
            ariaLabel="미션"
            value={missionId}
            onChange={value => {
              setMissionId(value);
              setPage(1);
            }}
            options={[
              { value: '', label: '전체 미션' },
              ...missions.map(mission => ({ value: mission.id, label: mission.title })),
            ]}
            className="w-full shrink-0 sm:w-80"
          />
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
            전체 <span className="font-semibold text-primary">{filtered.length}</span>건
          </p>
          <span className="text-xs text-muted">페이지당 {rowsPerPage}건</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-250 table-fixed text-left text-sm">
            <caption className="sr-only">학생별 {getPracticeListLabel(role)}</caption>
            <colgroup>
              {['12%', '18%', '40%', '16%', '14%'].map(width => (
                <col key={width} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-muted">
              <tr>
                {['이름', '아이디', '미션 이름', '진행률', '상태'].map(label => (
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
              {rows.map(row => (
                <tr
                  key={row.id}
                  data-table-row
                  className="cursor-pointer hover:bg-background"
                  onClick={event => {
                    if (!event.target.closest('button, a')) {
                      rememberList();
                      navigate(getProfessorPracticePath(row.student.id, row.mission.id, role), {
                        state: listState,
                      });
                    }
                  }}
                >
                  <td className="px-5 py-3 font-medium whitespace-nowrap">
                    <Link
                      to={getProfessorPracticePath(row.student.id, row.mission.id, role)}
                      state={listState}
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
                      aria-label={`${row.student.name} ${row.mission.title} 실습 조회`}
                      className="cursor-pointer text-left hover:text-primary"
                    >
                      {row.student.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">{row.student.username}</td>
                  <td className="break-words px-5 py-3">{row.mission.title}</td>
                  <td className="px-5 py-3">
                    <PracticeProgressBar
                      percent={row.percent}
                      status={row.status}
                      label={`${row.student.name} ${row.mission.title} 진행률`}
                    />
                  </td>
                  <td
                    className={`px-5 py-3 text-xs font-medium ${missionStatuses[row.status].className}`}
                  >
                    {missionStatuses[row.status].label}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-muted">
                    <ClipboardList
                      size={28}
                      className="mx-auto mb-3 text-disabled"
                      aria-hidden="true"
                    />
                    {allRows.length
                      ? '검색 조건에 맞는 실습이 없습니다.'
                      : '배정한 실습이 없습니다.'}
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
