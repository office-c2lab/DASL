import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import StatusToggle from '../../../components/forms/StatusToggle';
import { useToggleMissionStatus, useMissionMutationPending } from '../../../hooks/useMissions';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import { getProfessorMissionPath } from '../../../routes/professorMissionNavigation';
import MissionActionsMenu from './MissionActionsMenu';
import { formatMissionCreatedDate } from './missionManagementData';

export default function MissionManagementTable({
  rows,
  total,
  hasMissions,
  listState,
  onRemember,
}) {
  const { mutateAsync: toggleStatus } = useToggleMissionStatus();
  const pending = useMissionMutationPending();

  async function changeVisibility(mission) {
    try {
      const result = await toggleStatus(mission.id);
      toast.success(result.is_active ? '미션을 공개했습니다.' : '미션을 비공개로 변경했습니다.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, '공개 상태를 변경할 수 없습니다.'));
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
            <col className="w-[51%]" />
            <col className="w-[14%]" />
            <col className="w-[12%]" />
            <col className="w-[14%]" />
            <col className="w-[9%]" />
          </colgroup>
          <thead className="bg-background text-xs text-muted">
            <tr>
              {['미션명', '공개 상태', '활용 데이터셋', '등록일', '관리'].map(label => (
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
            {rows.map(({ mission, datasetCount }) => (
              <tr key={mission.id} className="hover:bg-background">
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
                      disabled={pending}
                      onChange={() => changeVisibility(mission)}
                      label={`${mission.title} 공개`}
                      showState={false}
                    />
                  </div>
                </td>
                <td className="px-4 py-4 text-text tabular-nums">
                  {datasetCount.toLocaleString('ko-KR')}개
                </td>
                <td className="px-4 py-4 text-xs whitespace-nowrap text-muted tabular-nums">
                  {mission.createdAt && !Number.isNaN(new Date(mission.createdAt).getTime()) ? (
                    <time dateTime={mission.createdAt}>
                      {formatMissionCreatedDate(mission.createdAt)}
                    </time>
                  ) : (
                    '—'
                  )}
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
                <td colSpan={5} className="px-4 py-16 text-center text-sm text-muted">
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
