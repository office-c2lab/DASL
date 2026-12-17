import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import { getProfessorSubmissionStudentsPath } from '../../../../routes/professorPracticeNavigation';

export default function PracticeSubmissionMissionList({ missions }) {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = location.state?.submissionMissionListState;
  const [searchInput, setSearchInput] = useState(restored?.searchInput ?? '');
  const [query, setQuery] = useState(restored?.query ?? '');
  const search = query.trim().toLocaleLowerCase('ko-KR');
  const filtered = missions.filter(mission =>
    mission.title.toLocaleLowerCase('ko-KR').includes(search)
  );
  const listState = {
    ...location.state,
    submissionMissionListState: { searchInput, query },
  };
  return (
    <div className="space-y-6">
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={() => {
          setSearchInput('');
          setQuery('');
        }}
        searchLabel="미션 검색"
        showSearchLabel={false}
        placeholder="미션 이름 검색"
      />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div data-table-list-header className="flex items-center justify-between gap-3 px-4 py-4">
          <p role="status" className="text-xs text-muted">
            미션{' '}
            <span className="font-semibold text-text">
              {filtered.length.toLocaleString('ko-KR')}
            </span>
            개
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 table-fixed text-left text-sm">
            <caption className="sr-only">미션별 제출 현황</caption>
            <colgroup>
              {['60%', '20%', '20%'].map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead className="bg-background text-xs text-muted">
              <tr>
                {['미션명', '제출한 학생', '제출 기록'].map((label, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="border-b border-border px-4 py-3 font-medium"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(mission => {
                const path = getProfessorSubmissionStudentsPath(mission.id);
                return (
                  <tr
                    key={mission.id}
                    className="cursor-pointer align-middle hover:bg-background"
                    onClick={event => {
                      if (!event.target.closest('a, button')) navigate(path, { state: listState });
                    }}
                  >
                    <th
                      scope="row"
                      className="px-4 py-4 font-medium leading-6 break-words text-text"
                    >
                      <Link
                        to={path}
                        state={listState}
                        className="rounded-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {mission.title}
                      </Link>
                    </th>
                    <td className="px-4 py-4 text-text tabular-nums">{mission.studentCount}명</td>
                    <td className="px-4 py-4 text-text tabular-nums">
                      {mission.submissionCount}개
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={3} className="px-5 py-16 text-center text-sm text-muted">
                    <ClipboardList
                      size={28}
                      className="mx-auto mb-3 text-disabled"
                      aria-hidden="true"
                    />
                    {missions.length
                      ? '검색 조건에 맞는 미션이 없습니다.'
                      : '조회할 미션이 없습니다.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
