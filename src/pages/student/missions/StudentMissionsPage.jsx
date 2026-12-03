import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import StudentMissionCard from './StudentMissionCard';
import { missionStatuses, studentMissions } from './studentMissionData';

const filters = [
  { value: 'all', label: '전체', summary: '전체 미션', className: 'text-text' },
  ...Object.entries(missionStatuses).map(([value, status]) => ({
    value,
    label: status.label,
    summary: status.label,
    className: status.className,
  })),
];
const sortOptions = [
  { value: 'default', label: '기본순' },
  { value: 'deadline', label: '제출 기한순' },
  { value: 'progress', label: '진행률순' },
  { value: 'title', label: '미션 이름순' },
];

export default function StudentMissionsPage() {
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('default');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const missions = studentMissions.filter(
    mission =>
      (filter === 'all' || mission.status === filter) &&
      [mission.title, mission.category, mission.professor].some(value =>
        value.toLocaleLowerCase('ko-KR').includes(query.toLocaleLowerCase('ko-KR'))
      )
  );

  function reset() {
    setFilter('all');
    setSort('default');
    setSearchInput('');
    setQuery('');
  }
  if (sort === 'deadline') missions.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (sort === 'progress')
    missions.sort((a, b) => b.completedSteps / b.totalSteps - a.completedSteps / a.totalSteps);
  if (sort === 'title') missions.sort((a, b) => a.title.localeCompare(b.title, 'ko'));

  return (
    <section aria-label="실습 미션" className="space-y-6">
      <h1 className="sr-only">실습 미션</h1>
      <dl
        aria-label="실습 미션 현황"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
      >
        {filters.map(item => (
          <div key={item.value} className="min-w-0 rounded-2xl border border-border bg-surface p-4">
            <dt className="text-sm text-muted">{item.summary}</dt>
            <dd className="mt-3 flex items-baseline gap-0.5">
              <span className={`text-2xl font-bold tabular-nums ${item.className}`}>
                {
                  studentMissions.filter(
                    mission => item.value === 'all' || mission.status === item.value
                  ).length
                }
              </span>
              <span className="text-sm text-muted">개</span>
            </dd>
          </div>
        ))}
      </dl>
      <ListFilterBar
        categories={filters.map(item => ({ key: item.value, label: item.label }))}
        activeCategory={filter}
        onCategoryChange={setFilter}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel="실습 미션 검색"
        showSearchLabel={false}
        placeholder="미션 이름, 분야, 담당 교수자 검색"
        filters={
          <CustomDropdown
            value={sort}
            options={sortOptions}
            onChange={setSort}
            ariaLabel="미션 정렬"
            className="w-full shrink-0 sm:w-36"
          />
        }
      />
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {filters.find(item => item.value === filter).label} 미션 {missions.length}개
      </div>
      {missions.length ? (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          {missions.map(mission => (
            <StudentMissionCard key={mission.id} mission={mission} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-16 text-sm text-muted">
          <ClipboardList size={28} className="text-disabled" aria-hidden="true" />
          <p>검색 조건에 맞는 실습 미션이 없습니다.</p>
        </div>
      )}
    </section>
  );
}
