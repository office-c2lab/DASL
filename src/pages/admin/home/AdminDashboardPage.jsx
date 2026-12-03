import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import { useDatasetsStore } from '../../../stores/useDatasetsStore';
import { useUsersStore } from '../../../stores/useUsersStore';
import { useBackupsStore } from '../../../stores/useBackupsStore';
import { useSecurityPolicyStore } from '../../../stores/useSecurityPolicyStore';
import { backupStatuses, formatBackupDate, nextBackupAt } from '../system/backup/backupData';
import { downloadOptions, resultOptions } from '../system/security-policy/securityPolicyData';
import { formatLogDate, logResults, systemLogs } from '../system/system-logs/systemLogData';
import SystemLogDetailDialog from '../system/system-logs/SystemLogDetailDialog';
import { createAccessHistory, datasetSectors } from './dashboardData';

const AccessChart = lazy(() =>
  import('./DashboardCharts').then(module => ({ default: module.AccessChart }))
);
const SectorChart = lazy(() =>
  import('./DashboardCharts').then(module => ({ default: module.SectorChart }))
);

function DashboardCard({ title, to, children, action, className = '' }) {
  return (
    <section
      aria-label={title}
      className={`min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5 ${className}`}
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
  const policy = useSecurityPolicyStore(state => state.policy);
  const latestBackup = [...backups].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )[0];
  const latestStatus = latestBackup && backupStatuses[latestBackup.status];
  const sectors = datasetSectors(datasets);
  const recentLogs = [...systemLogs]
    .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt))
    .slice(0, 5);
  const optionLabel = (options, value) =>
    options.find(option => option.value === value)?.label ?? '—';
  const professors = users.filter(user => user.role === 'professor');
  const students = users.filter(user => user.role === 'student');
  const missions = [
    ...new Map(
      datasets.flatMap(dataset => dataset.missions).map(mission => [mission.id, mission])
    ).values(),
  ];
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
      total: missions.length,
      unit: '개',
      detail: `진행 중 ${missions.filter(mission => mission.status === 'active').length}개`,
    },
  ];

  return (
    <section aria-label="관리자 홈 대시보드" className="space-y-5">
      <dl aria-label="플랫폼 전체 현황" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {overview.map(item => (
          <div key={item.label} className="min-w-0 rounded-2xl border border-border bg-surface p-4">
            <dt className="text-sm text-muted">{item.label}</dt>
            <dd className="mt-3">
              <span className="text-2xl font-bold text-text tabular-nums">
                {item.total.toLocaleString('ko-KR')}
              </span>
              <span className="ml-0.5 text-sm text-muted">{item.unit}</span>
              <span className="mt-2 block text-xs text-muted">{item.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <DashboardCard
          title="사용자 접속 현황"
          action={
            <CustomDropdown
              ariaLabel="접속 현황 기간"
              value={period}
              options={[
                { value: 7, label: '최근 7일' },
                { value: 30, label: '최근 30일' },
              ]}
              onChange={setPeriod}
              className="w-32"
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
        <DashboardCard title="데이터셋 분야별 현황">
          <Suspense
            fallback={
              <div className="h-52" role="status">
                차트를 불러오는 중입니다.
              </div>
            }
          >
            <SectorChart data={sectors} total={datasets.length} />
          </Suspense>
          <ul
            aria-label="데이터셋 분야별 개수"
            className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 text-xs"
          >
            {sectors.map(item => (
              <li key={item.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  {item.name}
                </span>
                <span className="shrink-0 font-medium tabular-nums">{item.value}개</span>
              </li>
            ))}
          </ul>
          {!datasets.length && (
            <p className="text-center text-xs text-muted">등록된 데이터셋이 없습니다.</p>
          )}
        </DashboardCard>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <DashboardCard title="데이터 백업 현황" to="/admin/system/backup">
          <SummaryRows
            rows={[
              [
                '자동 백업',
                settings.enabled ? '사용 중' : '사용 안 함',
                settings.enabled ? 'text-success' : 'text-muted',
              ],
              [
                '최근 백업 상태',
                latestStatus?.label ?? '이력 없음',
                latestStatus?.className ?? 'text-muted',
              ],
              ['최근 백업 일시', latestBackup ? formatBackupDate(latestBackup.createdAt) : '—'],
              ['다음 백업 예정', formatBackupDate(nextBackupAt(settings))],
              ['백업 보관 기간', `${settings.retention}일`],
            ]}
          />
        </DashboardCard>
        <DashboardCard title="데이터 보안 정책" to="/admin/system/data-security-policy">
          <SummaryRows
            rows={[
              ['기본 보안 정책', '항상 적용', 'text-muted'],
              ['최소 집계 건수', `${policy.minAggregationCount}건`],
              ['원본 데이터 다운로드', optionLabel(downloadOptions, policy.studentRawDownload)],
              ['분석 결과 공유', optionLabel(resultOptions, policy.resultSharing)],
              ['분석 결과 파일 출력', optionLabel(resultOptions, policy.resultFileExport)],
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
                      {formatLogDate(record.occurredAt)}
                    </button>
                  </td>
                  <td className="px-3 py-3">{record.username}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{record.category}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{record.action}</td>
                  <td className={`py-3 pl-3 ${logResults[record.result].className}`}>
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
