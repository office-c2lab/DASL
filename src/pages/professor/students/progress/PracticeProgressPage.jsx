import { useState } from 'react';
import { useLocation } from 'react-router-dom';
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
import { paginateUsers } from '../../../admin/users/userList';
import {
  getProfessorPracticeRows,
  filterProfessorPracticeRows,
  getPracticeDisplayStatus,
  getPracticeStageLabel,
  formatLastPracticeAt,
} from './practiceProgress';
import PracticeSubmissionList from './PracticeSubmissionList';
import PracticeProgressBar from './PracticeProgressBar';
import { studentMissionNavigation } from '../../../../routes/studentMissionNavigation';
import { getProfessorSubmissionRows } from './practiceSubmissions';
import { getPracticeListLabel } from '../../../../routes/professorPracticeNavigation';

const statuses = {
  notStarted: { label: '미진행', className: 'text-muted' },
  inProgress: { label: '진행 중', className: 'text-primary' },
  submitted: { label: '제출 완료', className: 'text-success' },
};
export default function PracticeProgressPage() {
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const rows = getProfessorSubmissionRows(data, { role, account }, { submissions });
  return (
    <section aria-label={getPracticeListLabel(role)}>
      <PracticeSubmissionList submissions={rows} active />
    </section>
  );
}

export function MissionPracticeProgress({ missionId }) {
  const location = useLocation();
  const restored = location.state?.missionPracticeListStates?.[missionId];
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const [status, setStatus] = useState(restored?.status ?? 'all');
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const allRows = getProfessorPracticeRows(data, { role, account }, (mission, student) =>
    getMissionPracticeState(
      { ...mission, status: 'notStarted' },
      student.id,
      getMissionDatasets(mission.id, data.datasets, mission),
      missionState,
      analysisState,
      { submissions }
    )
  ).filter(row => row.mission.id === missionId);
  const filtered = filterProfessorPracticeRows(allRows, { status, missionId, query });
  const { rows, currentPage, totalPages } = paginateUsers(filtered, page, rowsPerPage);
  function reset() {
    setStatus('all');
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  return (
    <>
      <section aria-label="미션별 실습 현황" className="space-y-6">
        <ListFilterBar
          value={searchInput}
          onValueChange={setSearchInput}
          onSearch={value => {
            setQuery(value);
            setPage(1);
          }}
          onReset={reset}
          searchLabel="실습 학생 검색"
          showSearchLabel={false}
          placeholder="학생명 검색"
          filters={
            <>
              <CustomDropdown
                ariaLabel="실습 상태"
                value={status}
                onChange={value => {
                  setStatus(value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: '전체 상태' },
                  ...Object.entries(statuses).map(([value, config]) => ({
                    value,
                    label: config.label,
                  })),
                ]}
                className="w-full shrink-0 sm:w-44"
              />
            </>
          }
        />
        <div
          ref={containerRef}
          className="overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div data-table-list-header className="flex items-center justify-between gap-3 px-4 py-4">
            <p role="status" className="text-xs text-muted">
              조회 결과{' '}
              <span className="font-semibold text-text">
                {filtered.length.toLocaleString('ko-KR')}
              </span>
              건
            </p>
            <span className="text-xs text-muted">페이지당 {rowsPerPage}건</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 table-fixed text-left text-sm">
              <caption className="sr-only">학생별 실습 현황</caption>
              <colgroup>
                {['14%', '28%', '25%', '13%', '20%'].map(width => (
                  <col key={width} style={{ width }} />
                ))}
              </colgroup>
              <thead className="bg-background text-xs text-muted">
                <tr>
                  {['학생명', '현재 실습 단계', '진행률', '상태', '최근 실습 일시'].map(label => (
                    <th
                      key={label}
                      scope="col"
                      className="border-b border-border px-4 py-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(row => {
                  const displayStatus =
                    statuses[getPracticeDisplayStatus(row.status)] ?? statuses.notStarted;
                  return (
                    <tr key={row.id} data-table-row className="align-middle">
                      <th scope="row" className="px-4 py-3 text-left font-medium text-text">
                        {row.student.name}
                      </th>
                      <td className="px-4 py-3 text-sm leading-6 break-words text-text">
                        {row.status === 'notStarted'
                          ? '미시작'
                          : ['submitted', 'reviewed'].includes(row.status)
                            ? studentMissionNavigation.submission.label
                            : getPracticeStageLabel(row)}
                      </td>
                      <td className="px-4 py-3">
                        <PracticeProgressBar
                          percent={row.percent}
                          status={row.status}
                          label={`${row.student.name} ${row.mission.title} 진행률`}
                        />
                      </td>
                      <td
                        className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${displayStatus.className}`}
                      >
                        {displayStatus.label}
                      </td>
                      <td className="px-4 py-3 text-xs leading-6 whitespace-nowrap text-muted tabular-nums">
                        {row.lastPracticedAt ? (
                          <time dateTime={row.lastPracticedAt}>
                            {formatLastPracticeAt(row.lastPracticedAt)}
                          </time>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-16 text-center text-sm text-muted">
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
      </section>
      <FixedPaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        reserveHeight={reserveHeight}
      />
    </>
  );
}
