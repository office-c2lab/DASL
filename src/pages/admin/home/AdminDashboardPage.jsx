import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useUsersStore } from '../../../stores/useUsersStore';
import { useBackupsStore } from '../../../stores/useBackupsStore';
import { useProfessorMissionsStore } from '../../../stores/useProfessorMissionsStore';
import { backupStatuses, backupCycleLabel, formatBackupDate } from '../system/backup/backupData';
import { formatLogDate, logResults, systemLogs } from '../system/system-logs/systemLogData';
import SystemLogDetailDialog from '../system/system-logs/SystemLogDetailDialog';
import { createAccessHistory, getAdminDashboardData } from './dashboardData';

const AccessChart = lazy(() =>
  import('./DashboardCharts').then(module => ({ default: module.AccessChart }))
);
const DashboardDonutChart = lazy(() => import('../../../components/charts/DashboardDonutChart'));

function DashboardCard({ title, to, children, action, className = '' }) {
  return (
    <section
      aria-label={title}
      className={`min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5 ${className}`}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {to && (
          <Link
            to={to}
            aria-label={`${title} 더보기`}
            className="inline-flex shrink-0 items-center gap-1 text-xs text-muted hover:text-primary"
          >
            더보기
            <ChevronRight size={13} aria-hidden="true" />
          </Link>
        )}
        {action}
      </header>
      {children}
    </section>
  );
}

function SummaryRows({ rows }) {
  return (
    <dl className="space-y-3 text-xs">
      {rows.map(([label, value, color]) => (
        <div key={label} className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted">{label}</dt>
          <dd className={`text-right break-words tabular-nums ${color ?? 'text-text'}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState(7);
  const [selectedLog, setSelectedLog] = useState(null);
  const datasets = useDatasetsStore(state => state.datasets);
  const users = useUsersStore(state => state.users);
  const settings = useBackupsStore(state => state.settings);
  const backups = useBackupsStore(state => state.backups);
  const missions = useProfessorMissionsStore(state => state.missions);
  const dashboard = getAdminDashboardData(datasets, users, missions);
  const accountStatus = [
    { name: '활성 계정', value: dashboard.activeAccountCount, color: 'var(--color-primary)' },
    { name: '비활성 계정', value: dashboard.inactiveAccountCount, color: 'var(--color-border)' },
  ];
  const latestBackup = [...backups].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )[0];
  const latestStatus = latestBackup && backupStatuses[latestBackup.status];
  const recentLogs = [...systemLogs]
    .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt))
    .slice(0, 5);
  const professors = users.filter(user => user.role === 'professor');
  const students = users.filter(user => user.role === 'student');
  const overview = [
    {
      label: '전체 교수자',
      total: professors.length,
      unit: '명',
      detail: `활성 ${professors.filter(user => user.status === 'active').length}명`,
    },
    {
      label: '전체 학생',
      total: students.length,
      unit: '명',
      detail: `활성 ${students.filter(user => user.status === 'active').length}명`,
    },
    {
      label: '전체 데이터셋',
      total: datasets.length,
      unit: '개',
      detail: `활성 ${datasets.filter(dataset => dataset.active).length}개`,
    },
    {
      label: '전체 실습 미션',
      total: dashboard.missionCount,
      unit: '개',
      detail: `운영 중 ${dashboard.operatingMissionCount}개`,
    },
  ];

  return (
    <section aria-label="관리자 홈 대시보드" className="space-y-4">
      <dl aria-label="플랫폼 전체 현황" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {overview.map(item => (
          <div key={item.label} className="min-w-0 rounded-xl border border-border bg-surface p-4">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="mt-2">
              <span className="text-2xl font-bold text-text tabular-nums">
                {item.total.toLocaleString('ko-KR')}
              </span>
              <span className="ml-0.5 text-sm text-muted">{item.unit}</span>
              <span className="mt-1 block text-xs text-muted">{item.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <DashboardCard
          title="사용자 접속 현황"
          action={
            <CustomDropdown
              compact
              ariaLabel="접속 현황 기간"
              value={period}
              options={[
                { value: 7, label: '최근 7일' },
                { value: 30, label: '최근 30일' },
              ]}
              onChange={setPeriod}
              className="w-28"
            />
          }
        >
          <Suspense
            fallback={
              <div className="h-60" role="status">
                차트를 불러오는 중입니다.
              </div>
            }
          >
            <AccessChart
              data={createAccessHistory(period, {
                students: students.filter(user => user.status === 'active').length,
                professors: professors.filter(user => user.status === 'active').length,
              })}
            />
          </Suspense>
        </DashboardCard>
        <DashboardCard title="사용자 계정 상태">
          <Suspense
            fallback={
              <div className="h-56" role="status">
                <span className="sr-only">차트를 불러오는 중입니다.</span>
              </div>
            }
          >
            <DashboardDonutChart
              data={accountStatus}
              total={dashboard.accountCount}
              label="전체 사용자"
              unit="명"
              detail={`활성 비율 ${dashboard.activeAccountRate}%`}
              emptyLabel="등록된 사용자 없음"
            />
          </Suspense>
          <ul aria-label="사용자 계정 상태별 인원" className="mt-5 space-y-3 text-xs">
            {accountStatus.map(item => (
              <li key={item.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  {item.name}
                </span>
                <span className="font-medium tabular-nums">{item.value}명</span>
              </li>
            ))}
          </ul>
        </DashboardCard>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <DashboardCard title="데이터셋 운영 현황">
          <SummaryRows
            rows={[
              ['전체 데이터셋', `${dashboard.datasetCount}개`],
              ['활성 데이터셋', `${dashboard.activeDatasetCount}개`],
              ['비활성 데이터셋', `${dashboard.inactiveDatasetCount}개`],
              ['미션에 사용 중', `${dashboard.usedDatasetCount}개`],
            ]}
          />
        </DashboardCard>
        <DashboardCard title="데이터 백업 현황">
          <SummaryRows
            rows={[
              ['백업 방식', settings.enabled ? '자동 백업' : '수동 백업'],
              ['백업 주기', settings.enabled ? `${backupCycleLabel(settings)} 1회` : '설정 안 함'],
              [
                '최근 백업 일시',
                latestBackup ? formatBackupDate(latestBackup.createdAt) : '이력 없음',
              ],
              [
                '백업 상태',
                latestBackup?.status === 'completed'
                  ? '정상'
                  : (latestStatus?.label ?? '이력 없음'),
                latestBackup?.status === 'completed' ? 'text-primary' : 'text-muted',
              ],
            ]}
          />
        </DashboardCard>
      </div>
      <DashboardCard title="최근 시스템 로그" to="/admin/system/logs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-140 text-left text-xs">
            <caption className="sr-only">최근 시스템 로그 5건</caption>
            <thead className="text-muted">
              <tr>
                {['발생 일시', '사용자', '구분', '작업 내용', '결과'].map(label => (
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
              {recentLogs.map(record => (
                <tr
                  key={record.id}
                  onClick={() => setSelectedLog(record)}
                  className="cursor-pointer hover:bg-background"
                >
                  <td className="py-3 pr-3 tabular-nums">
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        setSelectedLog(record);
                      }}
                      aria-label={`${record.id} 로그 상세 보기`}
                      className="cursor-pointer whitespace-nowrap hover:text-primary"
                    >
                      {formatLogDate(record.occurredAt).slice(0, -3)}
                    </button>
                  </td>
                  <td className="px-3 py-3">{record.username}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{record.category}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{record.action}</td>
                  <td
                    className={`py-3 pl-3 ${record.result === 'success' ? 'text-muted' : 'font-medium text-primary'}`}
                  >
                    {logResults[record.result].label}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardCard>
      {selectedLog && (
        <SystemLogDetailDialog record={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </section>
  );
}
