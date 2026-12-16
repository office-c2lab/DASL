import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import useStudentResults from '../../../hooks/useStudentResults';
import StudentResultCard from './StudentResultCard';
import { getStudentResultMissions } from './studentResults';

const sortOptions = [
  { value: 'recent', label: '최근 제출순' },
  { value: 'title', label: '미션 이름순' },
];

export default function StudentResultsPage() {
  const { records } = useStudentResults();
  const [sort, setSort] = useState('recent');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const allResults = getStudentResultMissions(records);
  const results = getStudentResultMissions(records, { query, sort });

  function reset() {
    setSort('recent');
    setSearchInput('');
    setQuery('');
  }

  return (
    <section aria-label="나의 실습 결과" className="space-y-6">
      <h1 className="sr-only">나의 실습 결과</h1>
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel="실습 결과 검색"
        showSearchLabel={false}
        placeholder="미션 이름, 담당 교수자 검색"
        filters={
          <>
            <CustomDropdown
              value={sort}
              options={sortOptions}
              onChange={setSort}
              ariaLabel="실습 결과 정렬"
              className="w-full shrink-0 sm:w-40"
            />
          </>
        }
      />
      <p className="sr-only" aria-live="polite">
        실습 결과 {results.length}개
      </p>
      {results.length ? (
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map(mission => (
            <StudentResultCard key={mission.id} mission={mission} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-16 text-sm text-muted">
          <ClipboardList size={28} className="text-disabled" aria-hidden="true" />
          <p>
            {allResults.length
              ? '검색 조건에 맞는 실습 결과가 없습니다.'
              : '아직 제출한 실습 결과가 없습니다.'}
          </p>
        </div>
      )}
    </section>
  );
}
