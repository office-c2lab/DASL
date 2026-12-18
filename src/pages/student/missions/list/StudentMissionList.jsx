import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import StudentMissionCard from './StudentMissionCard';
import useStudentMissions from '../../../../hooks/useStudentMissions';
import { useStudentMissionListQuery } from '../../../../hooks/useStudentMissionApi';
import StudentMissionQueryState from '../shared/StudentMissionQueryState';
import { getStudentMissionList, hasStudentMissionSubmissionHistory } from './studentMissionList';
import { useAuthStore } from '../../../../stores/useAuthStore';
import { useStudentSubmissionStore } from '../../../../stores/useStudentSubmissionStore';
import { useMissionAssignmentsStore } from '../../../../stores/useMissionAssignmentsStore';

const filters = [
  { value: 'all', label: '전체 미션' },
  { value: 'unstarted', label: '미진행' },
  { value: 'working', label: '진행 중' },
  { value: 'experienced', label: '완료 이력' },
];

export default function StudentMissionList() {
  const missionsWithProgress = useStudentMissions();
  const listQuery = useStudentMissionListQuery();
  const studentId = useAuthStore(
    state => state.profile.userId || state.profile.username || state.name
  );
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const data = useMissionAssignmentsStore(state => state.data);
  const studentMissions = missionsWithProgress.map(mission => {
    const key = JSON.stringify([studentId, mission.id]);
    return {
      ...mission,
      hasSubmissionHistory: hasStudentMissionSubmissionHistory(mission, {
        studentId,
        submissions: submissions[key],
        history: data.studentPracticeRounds?.[key]?.history,
        checkpoint: data.studentPracticeSnapshots?.[key],
      }),
    };
  });
  const pageLabel = '실습 미션';
  const [filter, setFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const missions = getStudentMissionList(studentMissions, { status: filter, query });

  function reset() {
    setFilter('all');
    setSearchInput('');
    setQuery('');
  }

  if (listQuery.isPending || listQuery.isError)
    return <StudentMissionQueryState query={listQuery} />;

  return (
    <section aria-label={pageLabel} className="space-y-6">
      <h1 className="sr-only">{pageLabel}</h1>
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={setQuery}
        onReset={reset}
        searchLabel="실습 미션 검색"
        showSearchLabel={false}
        placeholder="미션 이름, 담당 교수자 검색"
        filters={
          <CustomDropdown
            value={filter}
            options={filters}
            onChange={setFilter}
            ariaLabel="미션 상태"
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
