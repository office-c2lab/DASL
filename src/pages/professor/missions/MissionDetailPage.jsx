import { useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useMission, useDeleteMission } from '../../../hooks/useMissions';
import MissionQueryState from './MissionQueryState';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import {
  destructiveButtonClass,
  primaryButtonClass,
} from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { missionVisibility } from './missionManagementData';
import MissionDetailDatasets from './MissionDetailDatasets';
import MissionFormSection from './MissionFormSection';
import MissionObjectivesList from '../../../components/missions/MissionObjectivesList';
import { getMissionObjectives } from '../../student/missions/shared/missionObjectives';
import DeleteConfirmDialog from '../../../components/dialogs/DeleteConfirmDialog';
import { professorMissionListPath } from '../../../routes/professorMissionNavigation';
import { MissionPracticeProgressTable } from '../students/progress/PracticeProgressPage';
import { getMockMissionPracticeRows } from '../../../mocks/missionPracticeMockData';

const detailTabs = [
  ['info', '미션 정보'],
  ['progress', '실습 현황'],
];

export default function MissionDetailPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const { mutateAsync: deleteMission, isPending: deletePending } = useDeleteMission();
  const deletingRef = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = detailTabs.some(([value]) => value === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'info';
  const tabId = useId();
  function changeTab(value) {
    const next = new URLSearchParams(searchParams);
    if (value === 'info') next.delete('tab');
    else next.set('tab', value);
    setSearchParams(next, { replace: true, state: location.state });
  }
  function moveTab(event, index) {
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % detailTabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + detailTabs.length) % detailTabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? detailTabs.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    changeTab(detailTabs[next][0]);
    document.getElementById(`${tabId}-${detailTabs[next][0]}`)?.focus();
  }
  const query = useMission(missionId);
  const detail = query.data;
  const listState = { missionListState: location.state?.missionListState };

  if (query.isPending || query.isError) return <MissionQueryState query={query} />;

  const { mission, overview } = detail;
  const visibility = missionVisibility[mission.visibility];
  const practiceDatasets = detail.datasets;
  return (
    <section aria-labelledby="mission-detail-title" className="space-y-6">
      <header className="flex items-start gap-3 border-b border-border pb-6">
        <Link
          to="/professor/missions"
          state={listState}
          aria-label="미션 목록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1
          id="mission-detail-title"
          className="min-w-0 flex-1 pt-1 break-words text-xl font-semibold text-text"
        >
          {mission.title}
        </h1>
        <span
          className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-4 py-2 text-sm font-semibold ${visibility?.className ?? 'bg-background text-muted'}`}
        >
          {visibility?.label ?? '미등록'}
        </span>
      </header>
      <nav
        role="tablist"
        aria-label="미션 상세 보기"
        className="flex gap-6 overflow-x-auto border-b border-border"
      >
        {detailTabs.map(([value, label], index) => (
          <button
            key={value}
            id={`${tabId}-${value}`}
            type="button"
            role="tab"
            aria-selected={tab === value}
            aria-controls={`${tabId}-${value}-panel`}
            tabIndex={tab === value ? 0 : -1}
            onClick={() => changeTab(value)}
            onKeyDown={event => moveTab(event, index)}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center border-b-2 pb-3 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary ${tab === value ? 'border-primary font-semibold text-primary' : 'border-transparent font-medium text-muted hover:text-primary'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <div
        id={`${tabId}-info-panel`}
        role="tabpanel"
        aria-labelledby={`${tabId}-info`}
        hidden={tab !== 'info'}
      >
        <div className="space-y-8">
          <MissionFormSection title="실습 내용">
            {overview.background && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-text">실습 배경 및 역할</h3>
                <p className="whitespace-pre-wrap text-sm leading-7 text-muted">
                  {overview.background}
                </p>
              </div>
            )}
            {getMissionObjectives(overview).length > 0 && (
              <div className="space-y-4 border-t border-border pt-5">
                <h3 className="text-base font-semibold text-text">실습 수행 목표</h3>
                <MissionObjectivesList objectives={getMissionObjectives(overview)} />
              </div>
            )}
          </MissionFormSection>
          <MissionFormSection title="활용 데이터셋">
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                데이터셋 <span className="ml-1 text-muted">{practiceDatasets.length}개</span>
              </h3>
              <MissionDetailDatasets datasets={practiceDatasets} label="데이터셋" />
            </div>
          </MissionFormSection>
        </div>
        <PageActionBar label="미션 상세 작업">
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              disabled={deletePending}
              onClick={() => setDeleting(true)}
              aria-haspopup="dialog"
              className={destructiveButtonClass}
            >
              삭제
            </button>
            <Link
              to={`/professor/missions/${encodeURIComponent(mission.id)}/edit`}
              state={listState}
              className={primaryButtonClass}
            >
              수정
            </Link>
          </div>
        </PageActionBar>
      </div>
      <div
        id={`${tabId}-progress-panel`}
        role="tabpanel"
        aria-labelledby={`${tabId}-progress`}
        hidden={tab !== 'progress'}
      >
        {tab === 'progress' && (
          <MissionPracticeProgressTable
            key={mission.id}
            missionId={mission.id}
            allRows={getMockMissionPracticeRows(mission)}
          />
        )}
      </div>
      {deleting && (
        <DeleteConfirmDialog
          name={mission.title}
          entityLabel="미션"
          pending={deletePending}
          onCancel={() => {
            if (!deletingRef.current) setDeleting(false);
          }}
          onConfirm={async () => {
            if (deletingRef.current) return;
            deletingRef.current = true;
            try {
              await deleteMission(mission.id);
              toast.success('미션이 삭제되었습니다.');
              navigate(professorMissionListPath, { replace: true, state: listState });
            } catch (error) {
              toast.error(getApiErrorMessage(error, '미션을 삭제할 수 없습니다.'));
            } finally {
              deletingRef.current = false;
            }
          }}
        />
      )}
    </section>
  );
}
