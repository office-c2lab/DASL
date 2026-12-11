import { Link, useLocation, useParams } from 'react-router-dom';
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

export default function MissionDetailPage() {
  const { missionId } = useParams();
  const location = useLocation();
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
  const practiceDatasets = detail.datasets.filter(item => item.purpose === 'practice');
  const linkageDatasets = detail.datasets.filter(item => item.purpose === 'linkage');
  const roleRows = [
    ['소속 기관', overview.institution],
    ['담당 부서', overview.department],
    ['수행 역할', overview.role],
  ].filter(([, value]) => value?.trim());
  return (
    <section aria-labelledby="mission-detail-title" className="space-y-8">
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
      </header>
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
              <h3 className="text-sm font-medium text-text">실습 배경</h3>
              <p className="whitespace-pre-wrap text-sm leading-7 text-muted">
                {overview.background}
              </p>
            </div>
          )}
          {overview.goals?.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">수행 목표</h3>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
                {overview.goals.map((goal, index) => (
                  <li key={index} className="whitespace-pre-wrap">
                    {goal}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {overview.instructions?.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">수행 안내</h3>
              <ol className="space-y-4">
                {overview.instructions.map((instruction, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-soft-blue text-xs font-medium text-primary"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="whitespace-pre-wrap text-sm font-medium text-text">
                        {instruction.title}
                      </h4>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-muted">
                        {instruction.description}
                      </p>
                      {instruction.analysisScope?.length > 0 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-medium text-muted">
                            분석 범위
                          </summary>
                          <dl className="mt-2 space-y-2 text-xs leading-5">
                            {instruction.analysisScope.map(scope => (
                              <div key={scope.label} className="flex gap-4">
                                <dt className="shrink-0 text-muted">{scope.label}</dt>
                                <dd className="whitespace-pre-wrap text-text">
                                  {scope.description}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {roleRows.length > 0 && (
            <details className="border-t border-border pt-4">
              <summary className="cursor-pointer text-sm font-medium text-muted">수행 역할</summary>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                {roleRows.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted">{label}</dt>
                    <dd className="mt-1.5 whitespace-pre-wrap text-text">{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </MissionFormSection>
        <MissionFormSection title="데이터셋">
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-text">
              실습용 데이터셋 <span className="ml-1 text-muted">{practiceDatasets.length}개</span>
            </h3>
            <MissionDetailDatasets datasets={practiceDatasets} label="실습용 데이터셋" />
          </div>
          {linkageDatasets.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-text">
                연계용 데이터셋 <span className="ml-1 text-muted">{linkageDatasets.length}개</span>
              </h3>
              <MissionDetailDatasets datasets={linkageDatasets} label="연계용 데이터셋" />
            </div>
          )}
        </MissionFormSection>
        {overview.deliverables?.length > 0 && (
          <MissionFormSection title="제출 결과물">
            <details>
              <summary className="cursor-pointer text-sm font-medium text-text">
                제출 항목 {overview.deliverables.length}개
              </summary>
              <ul className="mt-4 divide-y divide-border">
                {overview.deliverables.map((deliverable, index) => (
                  <li key={index} className="space-y-1 py-3 first:pt-0 last:pb-0">
                    <h3 className="whitespace-pre-wrap text-sm font-medium text-text">
                      {deliverable.title}
                    </h3>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
                      {deliverable.description}
                    </p>
                  </li>
                ))}
              </ul>
            </details>
          </MissionFormSection>
        )}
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
    </section>
  );
}
