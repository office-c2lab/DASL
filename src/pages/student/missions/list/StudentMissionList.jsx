import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import StudentMissionCard from './StudentMissionCard';
import { missionStatuses } from '../shared/studentMissionData';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { getStudentMissionList, getStudentMissionListStatus } from './studentMissionList';

const sortOptions = [
  { value: 'default', label: '기본순' },
  { value: 'title', label: '미션 이름순' },
];

export default function StudentMissionList() {
  const studentMissions = useStudentMissions();
  const pageLabel = '실습 미션';
  const filters = [
    { value: 'all', label: '전체' },
    ...['notStarted', 'inProgress'].map(value => ({ value, label: missionStatuses[value].label })),
  ];
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('default');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const missions = getStudentMissionList(studentMissions, { status: filter, query, sort });

  function reset() {
    setFilter('all');
    setSort('default');
    setSearchInput('');
    setQuery('');
  }

  return (
    <section aria-label={pageLabel} className="space-y-6">
      <h1 className="sr-only">{pageLabel}</h1>
      <ListFilterBar
        categories={filters.map(item => ({
          key: item.value,
          label: `${item.label} ${studentMissions.filter(mission => item.value === 'all' || getStudentMissionListStatus(mission) === item.value).length}`,
        }))}
        activeCategory={filter}
        onCategoryChange={setFilter}
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel="실습 미션 검색"
        showSearchLabel={false}
        placeholder="미션 이름, 담당 교수자 검색"
        filters={
          <>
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
          <p>
            {studentMissions.length
              ? '검색 조건에 맞는 실습 미션이 없습니다.'
              : '현재 배정된 실습 미션이 없습니다.'}
          </p>
        </div>
      )}
    </section>
  );
}
