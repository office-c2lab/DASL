import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';
import PageActionBar from '../../../layout/PageActionBar';
import { formatDatasetDate } from '../../admin/datasets/datasetData';
import { missionSteps } from '../../student/missions/shared/studentMissionData';
import { missionVisibility } from './missionManagementData';
import { getProfessorMissionDetail } from './missionDetailData';
import MissionDetailDatasets from './MissionDetailDatasets';

function DetailSection({ title, children }) {
  return (
    <section
      aria-label={title}
      className="space-y-4 border-b border-border pb-7 last:border-0 last:pb-0"
    >
      <h2 className="text-base font-semibold text-text">{title}</h2>
      {children}
    </section>
  );
}

export default function MissionDetailPage() {
  const { missionId } = useParams();
  const location = useLocation();
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const professor = useAuthStore(state => state.name);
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
  return (
    <section aria-labelledby="mission-detail-title" className="space-y-8">
      <header className="space-y-4">
        <div className="flex items-start gap-3">
          <Link
            to="/professor/missions"
            state={listState}
            aria-label="미션 목록으로 돌아가기"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex min-h-9 flex-wrap items-center gap-3">
              <h1 id="mission-detail-title" className="break-words text-xl font-semibold text-text">
                {mission.title}
              </h1>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${visibility?.className ?? 'bg-background text-muted'}`}
              >
                {visibility?.label ?? '미등록'}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">{mission.category}</p>
          </div>
        </div>
        {description && (
          <p className="whitespace-pre-wrap text-sm leading-7 text-muted">{description}</p>
        )}
      </header>

      <div className="space-y-7">
        <DetailSection title="기본 정보">
          <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['담당 교수자', professor],
              ['분야', mission.category],
              ['공개 상태', visibility?.label ?? '미등록'],
              ['실습용 데이터셋', `${practiceDatasets.length}개`],
              ['연계용 데이터셋', `${linkageDatasets.length}개`],
              ['실습 단계', `총 ${missionSteps.length}단계`],
              ['등록일', formatDatasetDate(mission.createdAt)],
            ].map(([label, value]) => (
              <div key={label} className="flex gap-4">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="min-w-0 break-words font-medium text-text">{value}</dd>
              </div>
            ))}
          </dl>
        </DetailSection>
        <DetailSection title="실습 배경 및 역할">
          <p className="whitespace-pre-wrap text-sm leading-7 text-muted">
            {overview.background || '등록된 실습 배경이 없습니다.'}
          </p>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            {[
              ['소속 기관', overview.institution],
              ['담당 부서', overview.department],
              ['수행 역할', overview.role],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="mt-1.5 whitespace-pre-wrap font-medium text-text">
                  {value || '미등록'}
                </dd>
              </div>
            ))}
          </dl>
        </DetailSection>
        <DetailSection title="실습 수행 목표">
          {overview.goals?.length ? (
            <ul className="list-disc space-y-3 pl-5 text-sm leading-6 text-muted">
              {overview.goals.map((goal, index) => (
                <li key={index} className="whitespace-pre-wrap">
                  {goal}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">등록된 수행 목표가 없습니다.</p>
          )}
        </DetailSection>
        <DetailSection title="세부 수행 안내">
          {overview.instructions?.length ? (
            <ol className="space-y-5">
              {overview.instructions.map((instruction, index) => (
                <li key={index} className="space-y-2">
                  <h3 className="whitespace-pre-wrap text-sm font-semibold text-text">
                    {index + 1}. {instruction.title}
                  </h3>
                  <p className="whitespace-pre-wrap text-sm leading-7 text-muted">
                    {instruction.description}
                  </p>
                  {instruction.analysisScope?.length > 0 && (
                    <dl className="space-y-2 rounded-xl bg-soft-blue p-4 text-xs">
                      {instruction.analysisScope.map(scope => (
                        <div key={scope.label} className="flex gap-4">
                          <dt className="shrink-0 text-muted">{scope.label}</dt>
                          <dd className="text-text">{scope.description}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">등록된 수행 안내가 없습니다.</p>
          )}
        </DetailSection>
        <DetailSection title="실습용 데이터셋">
          <p className="text-sm text-muted">
            프로파일링·보안 검토·전처리를 직접 수행하는 데이터셋입니다.
          </p>
          <MissionDetailDatasets datasets={practiceDatasets} label="실습용 데이터셋" />
        </DetailSection>
        <DetailSection title="연계용 데이터셋">
          <p className="text-sm text-muted">연계 단계에서 실습 결과와 결합하는 데이터셋입니다.</p>
          <MissionDetailDatasets datasets={linkageDatasets} label="연계용 데이터셋" />
        </DetailSection>
        <DetailSection title="최종 제출 결과물">
          {overview.deliverables?.length ? (
            <ul className="space-y-4">
              {overview.deliverables.map((deliverable, index) => (
                <li key={index}>
                  <h3 className="whitespace-pre-wrap text-sm font-semibold text-text">
                    {deliverable.title}
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted">
                    {deliverable.description}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">등록된 제출 결과물이 없습니다.</p>
          )}
        </DetailSection>
        <DetailSection title="실습 단계">
          <ol className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {missionSteps.map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-soft-blue text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="text-muted">{step}</span>
              </li>
            ))}
          </ol>
        </DetailSection>
      </div>
      <PageActionBar label="미션 상세 작업">
        <div className="flex w-full">
          <Link to="/professor/missions" state={listState} className={secondaryButtonClass}>
            목록
          </Link>
        </div>
      </PageActionBar>
    </section>
  );
}
