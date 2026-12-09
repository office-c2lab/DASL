import { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import useStudentMissions from '../../../hooks/useStudentMissions';
import { getMissionListSection } from '../missions/shared/missionProgress';
import StudentFeedbackCard from './StudentFeedbackCard';
import StudentFeedbackDialog from './StudentFeedbackDialog';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';

const sortOptions = [
  { value: 'recent', label: '검토 최신순' },
  { value: 'oldest', label: '검토 오래된순' },
  { value: 'title', label: '미션 이름순' },
];

export default function StudentFeedbackPage() {
  const reviewed = useStudentMissions().filter(
    mission => getMissionListSection(mission) === 'feedback'
  );
  const [selectedId, setSelectedId] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const selected = reviewed.find(mission => mission.id === selectedId);
  const missions = reviewed.filter(mission =>
    [mission.title, mission.category, mission.professor].some(value =>
      value.toLocaleLowerCase('ko-KR').includes(query.toLocaleLowerCase('ko-KR'))
    )
  );
  missions.sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title, 'ko');
    const dateA = Date.parse(a.feedback?.reviewedAt);
    const dateB = Date.parse(b.feedback?.reviewedAt);
    if (!Number.isFinite(dateA)) return Number.isFinite(dateB) ? 1 : 0;
    if (!Number.isFinite(dateB)) return -1;
    return sort === 'oldest' ? dateA - dateB : dateB - dateA;
  });
  function reset() {
    setSearchInput('');
    setQuery('');
    setSort('recent');
  }
  return (
    <section aria-label="교수자 피드백" className="space-y-6">
      <h1 className="sr-only">교수자 피드백</h1>
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel="교수자 피드백 검색"
        showSearchLabel={false}
        placeholder="미션 이름, 분야, 담당 교수자 검색"
        filters={
          <CustomDropdown
            value={sort}
            options={sortOptions}
            onChange={setSort}
            ariaLabel="피드백 정렬"
            className="w-full shrink-0 sm:w-40"
          />
        }
      />
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        교수자 피드백 {missions.length}개
      </p>
      {missions.length ? (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          {missions.map(mission => (
            <StudentFeedbackCard
              key={mission.id}
              mission={mission}
              onOpen={() => setSelectedId(mission.id)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-16 text-sm text-muted">
          <MessageSquare size={28} className="text-disabled" aria-hidden="true" />
          <p>
            {reviewed.length
              ? '검색 조건에 맞는 교수자 피드백이 없습니다.'
              : '아직 등록된 교수자 피드백이 없습니다.'}
          </p>
        </div>
      )}
      {selected && <StudentFeedbackDialog mission={selected} onClose={() => setSelectedId(null)} />}
    </section>
  );
}
