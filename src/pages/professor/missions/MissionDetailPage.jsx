import { useId } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { primaryButtonClass, secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { missionVisibility } from './missionManagementData';
import { getProfessorMissionDetail } from './missionDetailData';
import MissionDetailDatasets from './MissionDetailDatasets';
import MissionFormSection from './MissionFormSection';
import MissionDeliverables from '../../../components/missions/MissionDeliverables';
import MissionObjectivesList from '../../../components/missions/MissionObjectivesList';
import { getMissionObjectives } from '../../student/missions/shared/missionObjectives';
import MissionActionsMenu from './MissionActionsMenu';
import MissionAssignmentPage from '../students/assignments/MissionAssignmentPage';
import { MissionPracticeProgress } from '../students/progress/PracticeProgressPage';

const detailTabs = [
  ['info', '미션 정보'],
  ['assignments', '학생 배정'],
  ['progress', '실습 현황'],
];

export default function MissionDetailPage() {
  const { missionId } = useParams();
  const location = useLocation();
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
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const missions = useProfessorMissionsStore(state => state.missions);
  const datasets = useDatasetsStore(state => state.datasets);
  const detail = getProfessorMissionDetail(missions, missionId, datasets, { role, account });
  const listState = { missionListState: location.state?.missionListState };

  if (!detail)
    return (
      <section aria-label="미션을 찾을 수 없음" className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted">미션을 찾을 수 없거나 조회 권한이 없습니다.</p>
        <Link to="/professor/missions" state={listState} className={secondaryButtonClass}>
          목록으로 돌아가기
        </Link>
      </section>
    );

  const { mission, overview, description } = detail;
  const visibility = missionVisibility[mission.visibility];
  const practiceDatasets = detail.datasets;
  const roleRows = [
    ['담당 교수자', mission.professor || '미등록'],
    ['소속 기관', overview.institution],
    ['담당 부서', overview.department],
    ['수행 역할', overview.role || '미등록'],
  ].filter(([, value]) => value?.trim());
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
        <MissionActionsMenu key={mission.id} mission={mission} listState={listState} />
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
          <MissionFormSection title="기본 정보">
            <dl className="divide-y divide-border text-sm">
              {[
                ['분야', mission.category],
                ['공개 상태', visibility?.label ?? '미등록'],
                ['미션 소개', description],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5"
                  >
                    <dt className="text-muted">{label}</dt>
                    <dd className="min-w-0 whitespace-pre-wrap break-words leading-6 text-text">
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
          </MissionFormSection>
          <MissionFormSection title="실습 내용">
            {overview.background && overview.background !== description && (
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
            {roleRows.length > 0 && (
              <div className="border-t border-border pt-4">
                <h3 className="text-sm font-medium text-text">미션 정보</h3>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  {roleRows.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted">{label}</dt>
                      <dd className="mt-1.5 whitespace-pre-wrap text-text">{value}</dd>
                    </div>
                  ))}
                </dl>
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
          <MissionFormSection title="최종 제출 결과물">
            <MissionDeliverables />
          </MissionFormSection>
        </div>
        <PageActionBar label="미션 상세 작업">
          <div className="flex w-full items-center justify-between gap-2">
            <Link to="/professor/missions" state={listState} className={secondaryButtonClass}>
              목록
            </Link>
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
        id={`${tabId}-assignments-panel`}
        role="tabpanel"
        aria-labelledby={`${tabId}-assignments`}
        hidden={tab !== 'assignments'}
      >
        <MissionAssignmentPage key={mission.id} embedded />
      </div>
      <div
        id={`${tabId}-progress-panel`}
        role="tabpanel"
        aria-labelledby={`${tabId}-progress`}
        hidden={tab !== 'progress'}
      >
        <MissionPracticeProgress key={mission.id} missionId={mission.id} />
      </div>
    </section>
  );
}
