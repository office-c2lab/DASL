import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Eye } from 'lucide-react';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import FixedPaginationBar from '../../../../components/pagination/FixedPaginationBar';
import useAdaptiveRowsPerPage from '../../../../hooks/useAdaptiveRowsPerPage';
import { paginateUsers } from '../../../admin/users/userList';
import { getProfessorPracticePath } from '../../../../routes/professorPracticeNavigation';
import { formatLastPracticeAt } from './practiceProgress';
import {
  filterProfessorSubmissionRows,
  getSubmissionReviewStatus,
  practiceReviewStatuses,
} from './practiceSubmissions';

export default function PracticeSubmissionList({ submissions, active }) {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.submissionListState;
  const [missionId, setMissionId] = useState(restored?.missionId ?? '');
  const [reviewStatus, setReviewStatus] = useState(restored?.reviewStatus ?? 'all');
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const [page, setPage] = useState(restored?.page ?? 1);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const missions = [...new Map(submissions.map(row => [row.mission.id, row.mission])).values()];
  const filtered = filterProfessorSubmissionRows(submissions, { missionId, reviewStatus, query });
  const { rows, currentPage, totalPages } = paginateUsers(filtered, page, rowsPerPage);
  const listState = {
    ...location.state,
    submissionListState: { missionId, reviewStatus, searchInput, query, page: currentPage },
  };
  function rememberList() {
    navigate(`${location.pathname}${location.search}`, { replace: true, state: listState });
  }
  function reset() {
    setMissionId('');
    setReviewStatus('all');
    setSearchInput('');
    setQuery('');
    setPage(1);
  }
  return (
    <div className="space-y-6">
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={value => {
          setQuery(value);
          setPage(1);
        }}
        onReset={reset}
        searchLabel="제출 학생 검색"
        showSearchLabel={false}
        placeholder="학생명 검색"
        filters={
          <>
            <CustomDropdown
              ariaLabel="제출 미션"
              value={missionId}
              onChange={value => {
                setMissionId(value);
                setPage(1);
              }}
              className="w-full shrink-0 sm:w-56"
              options={[
                { value: '', label: '전체 미션' },
                ...missions.map(mission => ({ value: mission.id, label: mission.title })),
              ]}
            />
            <CustomDropdown
              ariaLabel="검토 상태"
              value={reviewStatus}
              onChange={value => {
                setReviewStatus(value);
                setPage(1);
              }}
              className="w-full shrink-0 sm:w-44"
              options={[
                { value: 'all', label: '전체 검토 상태' },
                ...Object.entries(practiceReviewStatuses).map(([value, config]) => ({
                  value,
                  label: config.label,
                })),
              ]}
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
            <caption className="sr-only">학생별 제출 결과</caption>
            <colgroup>
              {['14%', '36%', '20%', '15%', '15%'].map(width => (
                <col key={width} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-xs text-muted">
              <tr>
                {['학생명', '미션명', '제출 일시', '검토 상태', '관리'].map(label => (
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
                const reviewed = getSubmissionReviewStatus(row) === 'reviewed';
                const state = practiceReviewStatuses[reviewed ? 'reviewed' : 'pending'];
                const path = getProfessorPracticePath(row.student.id, row.mission.id);
                return (
                  <tr
                    key={row.id}
                    data-table-row
                    className="cursor-pointer align-top hover:bg-background"
                    onClick={event => {
                      if (!event.target.closest('a, button')) {
                        rememberList();
                        navigate(path, { state: listState });
                      }
                    }}
                  >
                    <th scope="row" className="px-4 py-4 font-medium text-text">
                      <Link
                        to={path}
                        state={listState}
                        onClick={rememberList}
                        aria-label={`${row.student.name} ${row.mission.title} 제출 결과 보기`}
                        className="rounded-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {row.student.name}
                      </Link>
                    </th>
                    <td className="px-4 py-4 leading-6 break-words text-text">
                      {row.mission.title}
                    </td>
                    <td className="px-4 py-4 text-xs leading-6 text-muted tabular-nums">
                      <time dateTime={row.submittedAt}>
                        {formatLastPracticeAt(row.submittedAt)}
                      </time>
                    </td>
                    <td className={`px-4 py-4 text-sm font-medium ${state.className}`}>
                      {state.label}
                    </td>
                    <td className="px-2 py-3">
                      <Link
                        to={reviewed ? path : `${path}?review=open`}
                        state={listState}
                        onClick={rememberList}
                        aria-label={`${row.student.name} ${row.mission.title} ${reviewed ? '결과 보기' : '검토하기'}`}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Eye size={14} aria-hidden="true" />
                        {reviewed ? '결과 보기' : '검토하기'}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center text-sm text-muted">
                    <ClipboardCheck
                      size={28}
                      className="mx-auto mb-3 text-disabled"
                      aria-hidden="true"
                    />
                    {submissions.length
                      ? '검색 조건에 맞는 제출 결과가 없습니다.'
                      : '제출된 결과가 없습니다.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {active && (
        <FixedPaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          reserveHeight={reserveHeight}
        />
      )}
    </div>
  );
}
