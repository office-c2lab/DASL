const kstOffset = 9 * 60 * 60 * 1000;

export const restoreSteps = [
  { key: 'validate', label: '백업 파일 검증', progressLabel: '백업 파일 검증 중' },
  { key: 'restrict', label: '시스템 이용 제한', progressLabel: '시스템 이용 제한 중' },
  { key: 'safety', label: '복구 전 안전 백업', progressLabel: '복구 전 안전 백업 중' },
  { key: 'restore', label: '데이터 복구', progressLabel: '데이터 복구 중' },
  { key: 'verify', label: '복구 데이터 검증', progressLabel: '복구 데이터 검증 중' },
  { key: 'normalize', label: '시스템 정상화', progressLabel: '시스템 정상화 중' },
];

export const backupStatuses = {
  completed: { label: '완료', className: 'text-success' },
  failed: { label: '실패', className: 'text-error' },
  running: { label: '진행 중', className: 'text-primary' },
  queued: { label: '대기', className: 'text-muted' },
};

export const restoreStatuses = {
  completed: { label: '성공', className: 'text-success' },
  failed: backupStatuses.failed,
};

export function normalizeBackupRecord(record) {
  const example = record.isExample || record.id?.startsWith('example-');
  const startedAt =
    record.status === 'queued'
      ? null
      : Object.hasOwn(record, 'startedAt')
        ? record.startedAt
        : record.createdAt;
  const terminal = ['completed', 'failed'].includes(record.status);
  const finishedAt = terminal
    ? (record.finishedAt ??
      (example && startedAt
        ? new Date(
            new Date(startedAt).getTime() + (record.status === 'completed' ? 24 : 12) * 1000
          ).toISOString()
        : null))
    : null;
  return {
    ...record,
    startedAt,
    finishedAt,
    progress:
      record.status === 'completed'
        ? 100
        : record.status === 'running'
          ? (record.progress ?? (example ? 65 : null))
          : null,
    memo: record.memo ?? '',
    targets: record.targets ?? [...backupTargets],
  };
}

export function formatBackupDuration(startedAt, finishedAt) {
  if (!startedAt || !finishedAt) return '—';
  const milliseconds = new Date(finishedAt).getTime() - new Date(startedAt).getTime();
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return '—';
  const seconds = Math.ceil(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return [hours ? `${hours}시간` : '', minutes ? `${minutes}분` : '', `${seconds % 60}초`]
    .filter(Boolean)
    .join(' ');
}

export const backupTargets = [
  '사용자 계정 정보',
  '데이터셋 및 버전 정보',
  '실습 미션 정보',
  '학생 실습 이력 및 분석 결과',
  '대시보드 및 보고서',
  '교수자 검토 및 피드백',
  '시스템 설정 및 보안 정책',
];

export const defaultBackupSettings = {
  enabled: true,
  cycle: 'daily',
  time: '03:00',
  weekday: '1',
  monthDay: '1',
  retention: '30',
};

export const backupCycles = [
  { value: 'daily', label: '매일' },
  { value: 'weekly', label: '매주' },
  { value: 'monthly', label: '매월' },
];
export const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

export function formatBackupDate(value, withSeconds = false) {
  if (!value) return '예정 없음';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '미등록';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hourCycle: 'h23',
  })
    .format(date)
    .replaceAll('-', '.');
}

export function backupCycleLabel(settings) {
  const cycle = backupCycles.find(item => item.value === settings.cycle)?.label;
  if (settings.cycle === 'weekly') return `${cycle} ${weekdays[Number(settings.weekday)]}`;
  if (settings.cycle === 'monthly') return `${cycle} ${settings.monthDay}일`;
  return cycle;
}

export function nextBackupAt(settings, now = new Date()) {
  if (!settings.enabled) return null;
  const local = new Date(now.getTime() + kstOffset);
  const [hour, minute] = settings.time.split(':').map(Number);
  for (let day = 0; day < 370; day += 1) {
    const candidate = new Date(
      Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day, hour, minute)
    );
    if (settings.cycle === 'weekly' && candidate.getUTCDay() !== Number(settings.weekday)) continue;
    if (settings.cycle === 'monthly' && candidate.getUTCDate() !== Number(settings.monthDay))
      continue;
    const instant = new Date(candidate.getTime() - kstOffset);
    if (instant > now) return instant.toISOString();
  }
  return null;
}

export function makeBackupName(now = new Date()) {
  return `backup_${formatBackupDate(now).replaceAll('.', '').replace(' ', '_').replace(':', '')}`;
}

export function createBackupStatusExamples(now = new Date()) {
  return ['running', 'failed', 'queued']
    .map((status, index) => {
      const date = new Date(now.getTime() - index * 15 * 60000);
      return {
        id: `example-backup-${status}`,
        name: makeBackupName(date),
        type: index === 0 ? 'auto' : 'manual',
        size: null,
        status,
        createdAt: date.toISOString(),
        actor: index === 0 ? '시스템' : '관리자',
        error: status === 'failed' ? '저장소에 연결할 수 없어 백업에 실패했습니다.' : '',
        isExample: true,
      };
    })
    .map(normalizeBackupRecord);
}

export function createRestoreStatusExamples(backups, now = new Date()) {
  const backup = backups.find(row => row.status === 'completed');
  if (!backup) return [];
  return ['failed']
    .map((status, index) => ({
      id: `example-restore-${status}`,
      backupId: backup.id,
      name: backup.name,
      type: backup.type,
      status,
      createdAt: new Date(now.getTime() - index * 20 * 60000).toISOString(),
      actor: '관리자',
      error: status === 'failed' ? '백업 파일 검증에 실패했습니다.' : '',
      isExample: true,
    }))
    .map(normalizeBackupRecord);
}

export function isBackupOperationRunning(records) {
  return records.some(row => ['running', 'queued'].includes(row.status) && !row.isExample);
}

export function backupDeletionReason(backup, backups, restores, operation) {
  if (!backup) return '백업을 찾을 수 없습니다.';
  const protectsBackup = job =>
    job &&
    (['running', 'queued'].includes(job.status) ||
      (job.status === 'failed' && job.rollbackStatus !== 'completed'));
  const protecting = [
    operation,
    ...restores.filter(
      job =>
        !job.isExample &&
        (['running', 'queued'].includes(job.status) || job.rollbackStatus === 'running')
    ),
  ].find(
    job => protectsBackup(job) && (job.backupId === backup.id || job.safetyBackupId === backup.id)
  );
  if (protecting?.safetyBackupId === backup.id)
    return '복구 및 검증에 필요한 안전 백업은 삭제할 수 없습니다.';
  if (protecting) return '복구 작업에서 사용 중인 백업은 삭제할 수 없습니다.';
  if (!['completed', 'failed'].includes(backup.status))
    return '완료 또는 실패한 백업만 삭제할 수 있습니다.';
  if (
    backup.status === 'completed' &&
    backup.restorable !== false &&
    backups.filter(row => row.status === 'completed' && row.restorable !== false).length <= 1
  )
    return '마지막 정상 백업은 삭제할 수 없습니다. 새 정상 백업을 생성한 후 삭제해 주세요.';
  if (protectsBackup(operation)) return '시스템 점검 중에는 백업을 삭제할 수 없습니다.';
  return '';
}

export function createBackupExamples(now = new Date()) {
  const local = new Date(now.getTime() + kstOffset);
  let latest =
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 3) - kstOffset;
  if (latest > now.getTime()) latest -= 86400000;
  const examples = [
    { offset: 0, size: 124.5, type: 'auto' },
    { offset: 1, size: 122.8, type: 'manual', hour: 16, minute: 20 },
    { offset: 1, size: 120.2, type: 'auto' },
    { offset: 2, size: null, type: 'auto', failed: true },
    { offset: 3, size: 118.4, type: 'auto' },
  ].map((item, index) => {
    const date = new Date(latest - item.offset * 86400000);
    if (item.hour) date.setTime(date.getTime() + ((item.hour - 3) * 60 + item.minute) * 60000);
    return {
      id: `example-backup-${index}`,
      name: makeBackupName(date),
      type: item.type,
      size: item.size === null ? null : Math.round(item.size * 1024 * 1024),
      status: item.failed ? 'failed' : 'completed',
      createdAt: date.toISOString(),
      actor: item.type === 'auto' ? '시스템' : '관리자',
      error: item.failed ? '저장 공간 부족으로 백업을 완료하지 못했습니다.' : '',
    };
  });
  return [...createBackupStatusExamples(now), ...examples].map(normalizeBackupRecord);
}

export function createRestoreExamples(backups) {
  const completed = backups.filter(row => row.status === 'completed');
  const examples = [
    { backup: completed[1], status: 'completed', offset: 600000, error: '' },
    {
      backup: completed.at(-1),
      status: 'failed',
      offset: 900000,
      error: '백업 파일 검증에 실패했습니다.',
    },
  ].map((item, index) => ({
    id: `example-restore-${index}`,
    backupId: item.backup.id,
    name: item.backup.name,
    type: item.backup.type,
    status: item.status,
    createdAt: new Date(new Date(item.backup.createdAt).getTime() + item.offset).toISOString(),
    actor: '관리자',
    error: item.error,
  }));
  return [...createRestoreStatusExamples(backups), ...examples].map(normalizeBackupRecord);
}

export function filterBackupHistory(
  records,
  { type = '', status = '', period = '', query = '' },
  now = new Date()
) {
  const local = new Date(now.getTime() + kstOffset);
  const start = period
    ? Date.UTC(
        local.getUTCFullYear(),
        local.getUTCMonth(),
        local.getUTCDate() - Number(period) + 1
      ) - kstOffset
    : -Infinity;
  const keyword = query.trim().toLocaleLowerCase('ko-KR');
  return records.filter(
    record =>
      (!type || record.type === type) &&
      (!status || record.status === status) &&
      (!period ||
        (new Date(record.createdAt).getTime() >= start &&
          new Date(record.createdAt).getTime() <= now.getTime())) &&
      (!keyword || record.name.toLocaleLowerCase('ko-KR').includes(keyword))
  );
}
