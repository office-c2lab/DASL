import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import MissionForm from './MissionForm';

export default function MissionRegistrationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const addMission = useProfessorMissionsStore(state => state.addMission);
  const listState = { missionListState: location.state?.missionListState };
  return (
    <section aria-labelledby="mission-registration-title" className="space-y-8">
      <header className="flex items-center gap-3 border-b border-border pb-6">
        <Link
          to="/professor/missions"
          state={listState}
          aria-label="미션 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 id="mission-registration-title" className="flex-1 text-xl font-semibold text-text">
          미션 등록
        </h1>
        <p className="text-xs text-muted">
          <span className="text-primary" aria-hidden="true">
            *
          </span>{' '}
          필수 입력
        </p>
      </header>
      <MissionForm
        onSave={addMission}
        onCancel={() => navigate('/professor/missions', { state: listState })}
        onSuccess={() => navigate('/professor/missions', { replace: true, state: listState })}
      />
    </section>
  );
}
