import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import StatusToggle from '../../../components/forms/StatusToggle';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import {
  getProfessorMissionPath,
  getProfessorMissionAssignmentPath,
} from '../../../routes/professorMissionNavigation';
import { missionVisibility } from './missionManagementData';
import MissionActionsMenu from './MissionActionsMenu';

export default function MissionManagementTable({
  rows,
  total,
  hasMissions,
  listState,
  onRemember,
}) {
  const setVisibility = useProfessorMissionsStore(state => state.setVisibility);

  function changeVisibility(mission, isPublic) {
    try {
      setVisibility(mission.id, isPublic);
      toast.success(isPublic ? '미션을 공개했습니다.' : '미션을 비공개로 변경했습니다.');
    } catch (error) {
      toast.error(error.message || '공개 상태를 변경할 수 없습니다.');
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface">
      <p className="px-4 py-4 text-xs text-muted" role="status">
        조회 결과 <span className="font-semibold text-text">{total.toLocaleString('ko-KR')}</span>건
      </p>
      <div className="overflow-x-auto rounded-b-2xl">
        <table className="w-full min-w-240 table-fixed text-left text-sm">
          <caption className="sr-only">미션 관리 목록</caption>
          <colgroup>
            <col className="w-[14%]" />
            <col className="w-[40%]" />
            <col className="w-[14%]" />
            <col className="w-[12%]" />
            <col className="w-[11%]" />
            <col className="w-[9%]" />
          </colgroup>
          <thead className="bg-background text-xs text-muted">
            <tr>
              {['분야', '미션명', '공개 상태', '활용 데이터셋', '배정 학생', '관리'].map(label => (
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
            {rows.map(({ mission, datasetCount, assignedCount }) => (
              <tr key={mission.id} className="hover:bg-background">
                <td className="px-4 py-4 text-muted">{mission.category}</td>
                <th scope="row" className="px-4 py-4 font-medium text-text">
                  <Link
                    to={getProfessorMissionPath(mission.id)}
                    state={listState}
                    onClick={onRemember}
                    className="rounded-sm leading-6 break-words hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {mission.title}
                  </Link>
                </th>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <StatusToggle
                      checked={mission.visibility === 'public'}
                      onChange={isPublic => changeVisibility(mission, isPublic)}
                      label={`${mission.title} 공개`}
                      showState={false}
                    />
                  </div>
                </td>
                <td className="px-4 py-4 text-text tabular-nums">
                  {datasetCount.toLocaleString('ko-KR')}개
                </td>
                <td
                  className={`px-4 py-4 tabular-nums ${assignedCount ? 'text-primary' : 'text-muted'}`}
                >
                  <Link
                    to={getProfessorMissionAssignmentPath(mission.id)}
                    state={listState}
                    onClick={onRemember}
                    aria-label={`${mission.title} 배정 학생 ${assignedCount}명 보기`}
                    className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {assignedCount.toLocaleString('ko-KR')}명
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <MissionActionsMenu
                      navigationOnly
                      mission={mission}
                      listState={listState}
                      onOpen={onRemember}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-4 py-16 text-center text-sm text-muted">
                  <BookOpen size={28} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
                  {hasMissions ? '검색 조건에 맞는 미션이 없습니다.' : '등록된 미션이 없습니다.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
