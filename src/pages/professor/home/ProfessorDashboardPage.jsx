import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useMissionAssignmentsStore } from '../../../stores/useMissionAssignmentsStore';
import { useStudentMissionStore } from '../../../stores/useStudentMissionStore';
import { useStudentAnalysisStore } from '../../../stores/useStudentAnalysisStore';
import { useStudentSubmissionStore } from '../../../stores/useStudentSubmissionStore';
import { getMissionPracticeState } from '../../student/missions/shared/missionProgress';
import { getMissionDatasets } from '../../student/missions/dataset/studentMissionDatasetData';
import { getProfessorPracticeRows } from '../students/progress/practiceProgress';
import {
  getProfessorPracticePath,
  professorPracticeListPath,
} from '../../../routes/professorPracticeNavigation';
import { getProfessorDashboardData, formatDashboardSubmittedAt } from './professorDashboardData';

const MissionStatusChart = lazy(() => import('./ProfessorDashboardCharts'));
const DashboardDonutChart = lazy(() => import('../../../components/charts/DashboardDonutChart'));
const cardClass = 'min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5';
const linkClass =
  'rounded-sm text-xs text-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary';

function DashboardCard({ title, to, actionLabel = '더보기', children, className = '' }) {
  return (
    <section aria-label={title} className={`${cardClass} ${className}`}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {to && (
          <Link
            to={to}
            aria-label={`${title} ${actionLabel}`}
            className={`inline-flex shrink-0 items-center gap-0.5 ${linkClass}`}
          >
            {actionLabel}
            <ChevronRight size={13} aria-hidden="true" />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

function SummaryRows({ rows }) {
  return (
    <dl className="divide-y divide-border text-sm">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="shrink-0 font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function OverallPracticeStatus({ dashboard }) {
  const { practiceCount, practiceStatus, submissionRate } = dashboard;
  const items = [
    { label: '제출 완료', value: practiceStatus.submitted, color: 'var(--color-primary)' },
    { label: '진행 중', value: practiceStatus.inProgress, color: 'var(--color-light-blue)' },
    { label: '미진행', value: practiceStatus.notStarted, color: 'var(--color-border)' },
  ];
  return (
    <>
      <Suspense
        fallback={
          <div className="h-56" role="status">
            <span className="sr-only">차트를 불러오는 중입니다.</span>
          </div>
        }
      >
        <DashboardDonutChart
          data={items.map(item => ({ name: item.label, value: item.value, color: item.color }))}
          total={practiceCount}
          label="전체 배정 실습"
          unit="건"
          detail={`제출률 ${submissionRate}%`}
          emptyLabel="배정된 실습 없음"
          ariaLabel={`전체 배정 실습 ${practiceCount}건, 제출률 ${submissionRate}%, ${items.map(item => `${item.label} ${item.value}건`).join(', ')}`}
        />
      </Suspense>
      <ul className="mt-5 space-y-3 text-xs">
        {items.map(item => (
          <li key={item.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
            <span className="tabular-nums">{item.value}건</span>
          </li>
        ))}
      </ul>
    </>
  );
}
export default function ProfessorDashboardPage() {
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username?.trim() || '');
  const data = useMissionAssignmentsStore(state => state.data);
  const missionState = useStudentMissionStore();
  const analysisState = useStudentAnalysisStore();
  const submissions = useStudentSubmissionStore(state => state.submissions);
  const actor = { role, account };
  const rows = getProfessorPracticeRows(data, actor, (mission, student) => {
    const datasets = Array.isArray(mission.datasetIds)
      ? data.datasets.filter(dataset => dataset.active && mission.datasetIds.includes(dataset.id))
      : getMissionDatasets(mission.id, data.datasets);
    return getMissionPracticeState(
      { ...mission, status: 'notStarted' },
      student.id,
      datasets,
      missionState,
      analysisState,
      { submissions }
    );
  });
  const dashboard = getProfessorDashboardData(data, actor, rows);
  const summary = [
    {
      label: '담당 학생',
      value: dashboard.studentCount,
      unit: '명',
      detail: `활성 학생 ${dashboard.activeStudentCount}명`,
      to: '/professor/users/students',
    },
    {
      label: '운영 미션',
      value: dashboard.missionCount,
      unit: '개',
      detail: `진행 중 ${dashboard.startedMissionCount}개`,
      to: '/professor/missions',
    },
    {
      label: '제출 완료',
      value: dashboard.submissionCount,
      unit: '건',
      detail: `검토 완료 ${dashboard.reviewedCount}건`,
      to: professorPracticeListPath,
    },
    {
      label: '검토 대기',
      value: dashboard.pendingCount,
      unit: '건',
      detail: dashboard.pendingCount ? '피드백 작성 필요' : '검토 대기 없음',
      to: professorPracticeListPath,
      state: { practiceListState: { status: 'submitted' } },
    },
  ];
  return (
    <section aria-label="교수자 홈 대시보드" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map(item => (
          <Link
            key={item.label}
            to={item.to}
            state={item.state}
            className={`${cardClass} transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary`}
            aria-label={`${item.label} ${item.value}${item.unit} 보기`}
          >
            <dl>
              <dt className="text-xs text-muted">{item.label}</dt>
              <dd className="mt-2 text-2xl font-bold tabular-nums">
                {item.value.toLocaleString('ko-KR')}
                <span className="ml-1 text-sm font-normal">{item.unit}</span>
              </dd>
            </dl>
            <p className="mt-1 text-xs text-muted">{item.detail}</p>
          </Link>
        ))}
      </div>
      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <DashboardCard title="미션별 실습 현황" to="/professor/missions" actionLabel="전체 미션">
          {dashboard.missions.length ? (
            <Suspense
              fallback={
                <p
                  role="status"
                  className="flex h-72 items-center justify-center text-sm text-muted"
                >
                  차트를 불러오는 중입니다.
                </p>
              }
            >
              <MissionStatusChart missions={dashboard.missions} />
            </Suspense>
          ) : (
            <p className="flex h-72 items-center justify-center text-sm text-muted">
              운영 중인 미션이 없습니다.
            </p>
          )}
        </DashboardCard>
        <DashboardCard title="전체 실습 상태">
          <OverallPracticeStatus dashboard={dashboard} />
        </DashboardCard>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <DashboardCard title="운영 미션 현황" to="/professor/missions">
          <SummaryRows
            rows={[
              ['전체 운영 미션', `${dashboard.missionCount}개`],
              ['실습 진행 중', `${dashboard.startedMissionCount}개`],
              ['실습 시작 전', `${dashboard.notStartedMissionCount}개`],
              ['전체 평균 진행률', `${dashboard.averageProgress}%`],
            ]}
          />
        </DashboardCard>
        <DashboardCard title="실습 데이터셋 현황" to="/professor/datasets">
          <SummaryRows
            rows={[
              ['전체 등록 데이터셋', `${dashboard.datasetCount}개`],
              ['사용 가능 데이터셋', `${dashboard.availableDatasetCount}개`],
              ['미션에 사용 중', `${dashboard.usedDatasetCount}개`],
              ['미사용 데이터셋', `${dashboard.unusedDatasetCount}개`],
            ]}
          />
        </DashboardCard>
      </div>
      <DashboardCard title="최근 제출 결과" to={professorPracticeListPath}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-150 text-left text-xs">
            <caption className="sr-only">최근 제출된 실습 결과 최대 5건</caption>
            <thead className="text-muted">
              <tr>
                {['학생명', '실습 미션', '제출 일시', '검토 상태', '관리'].map(label => (
                  <th
                    key={label}
                    scope="col"
                    className="border-b border-border px-3 pb-3 font-normal whitespace-nowrap first:pl-0 last:pr-0"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dashboard.recentSubmissions.map(row => (
                <tr key={row.id}>
                  <td className="py-3 pr-3 whitespace-nowrap font-medium">{row.student.name}</td>
                  <td className="max-w-80 px-3 py-3">
                    <Link
                      to={`${getProfessorPracticePath(row.student.id, row.mission.id)}?step=submission`}
                      className="hover:text-primary"
                    >
                      {row.mission.title}
                    </Link>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted tabular-nums">
                    <time dateTime={row.submittedAt}>
                      {formatDashboardSubmittedAt(row.submittedAt)}
                    </time>
                  </td>
                  <td
                    className={`px-3 py-3 whitespace-nowrap ${row.status === 'reviewed' ? 'text-muted' : 'font-medium text-primary'}`}
                  >
                    {row.status === 'reviewed' ? '검토 완료' : '검토 대기'}
                  </td>
                  <td className="py-3 pl-3 whitespace-nowrap">
                    <Link
                      to={`${getProfessorPracticePath(row.student.id, row.mission.id)}?step=submission&review=open`}
                      className="rounded-sm font-medium text-primary hover:text-deep-blue focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label={`${row.student.name} ${row.mission.title} ${row.status === 'reviewed' ? '검토 결과' : '검토하기'}`}
                    >
                      {row.status === 'reviewed' ? '검토 결과' : '검토하기'}
                    </Link>
                  </td>
                </tr>
              ))}
              {!dashboard.recentSubmissions.length && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted">
                    최근 제출된 실습이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </DashboardCard>
    </section>
  );
}
