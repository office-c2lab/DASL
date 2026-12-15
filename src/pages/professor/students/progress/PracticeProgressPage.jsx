import { useId, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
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
import { getProfessorSubmissionRows } from './practiceSubmissions';
import { getPracticeListLabel } from '../../../../routes/professorPracticeNavigation';

const statuses = {
  notStarted: { label: '미진행', className: 'text-muted' },
  inProgress: { label: '진행 중', className: 'text-primary' },
  submitted: { label: '제출 완료', className: 'text-success' },
};
const tabs = [
  ['progress', '실습 현황'],
  ['results', '제출 결과'],
];

export default function PracticeProgressPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'results' ? 'results' : 'progress';
  const tabId = useId();
  const restored = location.state?.practiceListState;
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const [status, setStatus] = useState(
    restored?.status === 'reviewed' ? 'submitted' : (restored?.status ?? 'all')
  );
  const [missionId, setMissionId] = useState(restored?.missionId ?? '');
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
  );
  const submissionRows = getProfessorSubmissionRows(data, { role, account }, { submissions });
  const missions = [...new Map(allRows.map(row => [row.mission.id, row.mission])).values()];
  const filtered = filterProfessorPracticeRows(allRows, { status, missionId, query });
  const { rows, currentPage, totalPages } = paginateUsers(filtered, page, rowsPerPage);
  function changeTab(value) {
    setSearchParams(
      previous => {
        const next = new URLSearchParams(previous);
        if (value === 'results') next.set('tab', value);
        else next.delete('tab');
        return next;
      },
      { replace: true, state: location.state }
    );
  }
  function moveTab(event, index) {
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowLeft'
        ? 1 - index
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? 1
            : null;
    if (next === null) return;
    event.preventDefault();
    changeTab(tabs[next][0]);
    document.getElementById(`${tabId}-${tabs[next][0]}`)?.focus();
  }
  function reset() {
    setStatus('all');
    setMissionId('');
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  return (
    <>
      <section aria-label={getPracticeListLabel(role)} className="space-y-6">
        <header>
          <nav
            role="tablist"
            aria-label="실습 현황 및 결과 보기"
            className="flex gap-6 border-b border-border"
          >
            {tabs.map(([value, label], index) => (
              <button
                key={value}
                id={`${tabId}-${value}`}
                type="button"
                role="tab"
                aria-selected={tab === value}
                aria-controls={`${tabId}-${value}-panel`}
                tabIndex={tab === value ? 0 : -1}
                onClick={() => changeTab(value)}
                onKeyDown={event => moveTab(event, index)}
                className={`inline-flex min-h-11 cursor-pointer items-center border-b-2 pb-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${tab === value ? 'border-primary font-semibold text-primary' : 'border-transparent font-medium text-muted hover:text-primary'}`}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>
        <div
          id={`${tabId}-progress-panel`}
          role="tabpanel"
          aria-labelledby={`${tabId}-progress`}
          hidden={tab !== 'progress'}
          className="space-y-6"
        >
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
                  className="w-full shrink-0 sm:w-56"
                />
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
            <div
              data-table-list-header
              className="flex items-center justify-between gap-3 px-4 py-4"
            >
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
              <table className="w-full min-w-225 table-fixed text-left text-sm">
                <caption className="sr-only">학생별 실습 현황</caption>
                <colgroup>
                  {['11%', '28%', '23%', '9%', '12%', '17%'].map(width => (
                    <col key={width} style={{ width }} />
                  ))}
                </colgroup>
                <thead className="bg-background text-xs text-muted">
                  <tr>
                    {['학생명', '미션명', '현재 단계', '진행률', '실습 상태', '최근 실습 일시'].map(
                      label => (
                        <th
                          key={label}
                          scope="col"
                          className="border-b border-border px-4 py-3 font-medium"
                        >
                          {label}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(row => {
                    const displayStatus =
                      statuses[getPracticeDisplayStatus(row.status)] ?? statuses.notStarted;
                    return (
                      <tr key={row.id} data-table-row className="align-top">
                        <th scope="row" className="px-4 py-4 text-left font-medium text-text">
                          {row.student.name}
                        </th>
                        <td className="px-4 py-4 leading-6 break-words text-text">
                          {row.mission.title}
                        </td>
                        <td className="px-4 py-4 leading-6 break-words text-muted">
                          {getPracticeStageLabel(row)}
                        </td>
                        <td className="px-4 py-4 text-right text-text tabular-nums">
                          {row.percent}%
                        </td>
                        <td
                          className={`px-4 py-4 text-sm font-medium whitespace-nowrap ${displayStatus.className}`}
                        >
                          {displayStatus.label}
                        </td>
                        <td className="px-4 py-4 text-xs leading-6 whitespace-nowrap text-muted tabular-nums">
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
                      <td colSpan={6} className="px-4 py-16 text-center text-sm text-muted">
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
        </div>
        <div
          id={`${tabId}-results-panel`}
          role="tabpanel"
          aria-labelledby={`${tabId}-results`}
          hidden={tab !== 'results'}
          className="min-h-64"
        >
          <PracticeSubmissionList submissions={submissionRows} active={tab === 'results'} />
        </div>
      </section>
      {tab === 'progress' && (
        <FixedPaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          reserveHeight={reserveHeight}
        />
      )}
    </>
  );
}
