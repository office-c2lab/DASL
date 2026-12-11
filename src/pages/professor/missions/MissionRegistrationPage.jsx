import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import MissionForm from './MissionForm';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { getProfessorMissionDetail } from './missionDetailData';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function MissionRegistrationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const copyFrom = params.get('copyFrom');
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const missions = useProfessorMissionsStore(state => state.missions);
  const datasets = useDatasetsStore(state => state.datasets);
  const source = copyFrom
    ? getProfessorMissionDetail(missions, copyFrom, datasets, { role, account })
    : null;
  const addMission = useProfessorMissionsStore(state => state.addMission);
  const listState = { missionListState: location.state?.missionListState };
  if (copyFrom && !source)
    return (
      <section aria-label="미션 복제 권한 없음" className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">복제할 미션을 찾을 수 없거나 복제 권한이 없습니다.</p>
        <Link to="/professor/missions" state={listState} className={secondaryButtonClass}>
          목록으로 돌아가기
        </Link>
      </section>
    );
  const returnPath = copyFrom
    ? `/professor/missions/${encodeURIComponent(copyFrom)}`
    : '/professor/missions';
  return (
    <section aria-labelledby="mission-registration-title" className="space-y-8">
      <header className="flex items-center gap-3 border-b border-border pb-6">
        <Link
          to={returnPath}
          state={listState}
          aria-label={copyFrom ? '원본 미션으로 돌아가기' : '미션 목록으로 돌아가기'}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 id="mission-registration-title" className="flex-1 text-xl font-semibold text-text">
          {copyFrom ? '미션 복제' : '미션 등록'}
        </h1>
        <p className="text-xs text-muted">
          <span className="text-primary" aria-hidden="true">
            *
          </span>{' '}
          필수 입력
        </p>
      </header>
      <MissionForm
        key={copyFrom || 'new'}
        source={source}
        onSave={draft => addMission(draft, { copyFrom })}
        onCancel={() => navigate(returnPath, { state: listState })}
        onSuccess={id =>
          navigate(
            copyFrom ? `/professor/missions/${encodeURIComponent(id)}` : '/professor/missions',
            { replace: true, state: copyFrom ? listState : undefined }
          )
        }
      />
    </section>
  );
}
