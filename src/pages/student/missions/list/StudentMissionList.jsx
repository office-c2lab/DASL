import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import StudentMissionCard from './StudentMissionCard';
import { missionStatuses } from '../shared/studentMissionData';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { getMissionListSection } from '../shared/missionProgress';

const sortOptions = [
  { value: 'default', label: '기본순' },
  { value: 'title', label: '미션 이름순' },
];

export default function StudentMissionList({ completed = false }) {
  const studentMissions = useStudentMissions().filter(
    mission => getMissionListSection(mission) === (completed ? 'results' : 'missions')
  );
  const pageLabel = completed ? '나의 실습 결과' : '실습 미션';
  const filters = [
    { value: 'all', label: '전체' },
    ...Object.entries(missionStatuses)
      .filter(
        ([status]) => getMissionListSection({ status }) === (completed ? 'results' : 'missions')
      )
      .map(([value, status]) => ({ value, label: status.label })),
  ];
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('default');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const categoryOptions = [
    { value: '', label: '전체 카테고리' },
    ...[...new Set(studentMissions.map(mission => mission.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'ko'))
      .map(value => ({ value, label: value })),
  ];
  const missions = studentMissions.filter(
    mission =>
      (filter === 'all' || mission.status === filter) &&
      (!category || mission.category === category) &&
      [mission.title, mission.category, mission.professor].some(value =>
        value.toLocaleLowerCase('ko-KR').includes(query.toLocaleLowerCase('ko-KR'))
      )
  );

  function reset() {
    setFilter('all');
    setCategory('');
    setSort('default');
    setSearchInput('');
    setQuery('');
  }
  if (sort === 'title') missions.sort((a, b) => a.title.localeCompare(b.title, 'ko'));

  return (
    <section aria-label={pageLabel} className="space-y-6">
      <h1 className="sr-only">{pageLabel}</h1>
      <ListFilterBar
        categories={
          completed
            ? []
            : filters.map(item => ({
                key: item.value,
                label: `${item.label} ${studentMissions.filter(mission => item.value === 'all' || mission.status === item.value).length}`,
              }))
        }
        activeCategory={filter}
        onCategoryChange={setFilter}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel={completed ? '실습 결과 검색' : '실습 미션 검색'}
        showSearchLabel={false}
        placeholder="미션 이름, 분야, 담당 교수자 검색"
        filters={
          <>
            <CustomDropdown
              value={category}
              options={categoryOptions}
              onChange={setCategory}
              ariaLabel="미션 카테고리"
              className="w-full shrink-0 sm:w-44"
            />
            <CustomDropdown
              value={sort}
              options={sortOptions}
              onChange={setSort}
              ariaLabel="미션 정렬"
              className="w-full shrink-0 sm:w-36"
            />
          </>
        }
      />
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {category || '전체 카테고리'} {filters.find(item => item.value === filter).label} 미션{' '}
        {missions.length}개
      </div>
      {missions.length ? (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          {missions.map(mission => (
            <StudentMissionCard key={mission.id} mission={mission} resultView={completed} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-16 text-sm text-muted">
          <ClipboardList size={28} className="text-disabled" aria-hidden="true" />
          <p>
            {studentMissions.length
              ? completed
                ? '검색 조건에 맞는 실습 결과가 없습니다.'
                : '검색 조건에 맞는 실습 미션이 없습니다.'
              : completed
                ? '완료한 실습 결과가 없습니다.'
                : '현재 진행할 실습 미션이 없습니다.'}
          </p>
        </div>
      )}
    </section>
  );
}
