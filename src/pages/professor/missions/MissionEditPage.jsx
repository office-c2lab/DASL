import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getProfessorMissionDetail } from './missionDetailData';
import MissionForm from './MissionForm';

export default function MissionEditPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const datasets = useDatasetsStore(state => state.datasets);
  const missions = useProfessorMissionsStore(state => state.missions);
  const updateMission = useProfessorMissionsStore(state => state.updateMission);
  const detail = getProfessorMissionDetail(missions, missionId, datasets, { role, account });
  const listState = { missionListState: location.state?.missionListState };
  if (!detail)
    return (
      <section aria-label="미션 수정 권한 없음" className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">미션을 찾을 수 없거나 수정 권한이 없습니다.</p>
        <Link to="/professor/missions" state={listState} className={secondaryButtonClass}>
          목록으로 돌아가기
        </Link>
      </section>
    );
  const detailPath = `/professor/missions/${encodeURIComponent(missionId)}`;
  return (
    <section aria-labelledby="mission-edit-title" className="space-y-8">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to={detailPath}
          state={listState}
          aria-label="미션 상세로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 id="mission-edit-title" className="pt-1 text-xl font-semibold text-text">
            미션 수정
          </h1>
          <p className="mt-2 break-words text-sm text-muted">{detail.mission.title}</p>
        </div>
        <p className="mt-2 text-xs text-muted">
          <span className="text-primary" aria-hidden="true">
            *
          </span>{' '}
          필수 입력
        </p>
      </header>
      <MissionForm
        key={missionId}
        detail={detail}
        onSave={draft => updateMission(missionId, draft)}
        onCancel={() => navigate(detailPath, { state: listState })}
        onSuccess={() => navigate(detailPath, { replace: true, state: listState })}
      />
    </section>
  );
}
