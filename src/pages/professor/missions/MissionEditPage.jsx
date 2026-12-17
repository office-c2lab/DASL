import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useMission, useUpdateMission } from '../../../hooks/useMissions';
import MissionQueryState from './MissionQueryState';
import MissionForm from './MissionForm';

export default function MissionEditPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = useMission(missionId);
  const detail = query.data;
  const { mutateAsync: updateMission } = useUpdateMission();
  const listState = { missionListState: location.state?.missionListState };
  if (query.isPending || query.isError) return <MissionQueryState query={query} />;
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
      </header>
      <MissionForm
        key={missionId}
        detail={detail}
        onSave={values => updateMission({ id: missionId, values })}
        onCancel={() => navigate(detailPath, { state: listState })}
        onSuccess={() => navigate(detailPath, { replace: true, state: listState })}
      />
    </section>
  );
}
