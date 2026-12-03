import { useState } from 'react';
import { Archive } from 'lucide-react';
import { toast } from 'sonner';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import ListFilterBar from '../../../../components/filters/ListFilterBar';
import FixedPaginationBar from '../../../../components/pagination/FixedPaginationBar';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';
import useAdaptiveRowsPerPage from '../../../../hooks/useAdaptiveRowsPerPage';
import { useBackupsStore } from '../../../../stores/useBackupsStore';
import { useRestoreSystemStore } from '../../../../stores/useRestoreSystemStore';
import { formatFileSize } from '../../datasets/datasetData';
import BackupRestoreDialog from './BackupRestoreDialog';
import BackupSettingsDialog from './BackupSettingsDialog';
import ManualBackupDialog from './ManualBackupDialog';
import BackupDetailDialog from './BackupDetailDialog';
import BackupStatus from './BackupStatus';
import BackupDeleteDialog from './BackupDeleteDialog';
import {
  backupCycleLabel,
  filterBackupHistory,
  formatBackupDate,
  nextBackupAt,
  isBackupOperationRunning,
  backupStatuses as statusDetails,
  restoreStatuses,
  backupDeletionReason,
} from './backupData';

const newView = () => ({ type: '', status: '', period: '', searchInput: '', query: '', page: 1 });
export default function BackupManagementPage() {
  const { settings, backups, restores, saveSettings, runBackup, restoreBackup, deleteBackup } =
    useBackupsStore();
  const [tab, setTab] = useState('backups');
  const [views, setViews] = useState({ backups: newView(), restores: newView() });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const systemOperation = useRestoreSystemStore(state => state.operation);
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const isBackup = tab !== 'restores';
  const savedView = views[tab] ?? views.backups;
  const view =
    !isBackup && savedView.status && !Object.hasOwn(restoreStatuses, savedView.status)
      ? { ...savedView, status: '' }
      : savedView;
  const records = isBackup
    ? backups
    : restores.filter(record => Object.hasOwn(restoreStatuses, record.status));
  const filtered = filterBackupHistory(records, view);
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const page = Math.min(view.page, totalPages);
  const rows = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const operationRunning = isBackupOperationRunning([...backups, ...restores]);
  const selected = dialog?.id
    ? (dialog.kind === 'restores' ? restores : backups).find(row => row.id === dialog.id)
    : null;
  const deleteReason =
    selected && dialog.kind === 'backups'
      ? backupDeletionReason(selected, backups, restores, systemOperation)
      : '';

  function changeView(patch) {
    setViews(previous => ({ ...previous, [tab]: { ...previous[tab], ...patch } }));
  }
  async function execute(options = {}) {
    if (busy) return;
    setBusy(true);
    const restoring = dialog.type === 'restore';
    try {
      if (restoring) {
        const request = restoreBackup(selected.id, options);
        const started = useBackupsStore
          .getState()
          .restores.some(
            record =>
              record.backupId === selected.id &&
              !record.isExample &&
              ['running', 'queued'].includes(record.status)
          );
        if (started) setDialog(null);
        await request;
      } else await runBackup(options);
      const target = restoring ? 'restores' : 'backups';
      setViews(previous => ({ ...previous, [target]: newView() }));
      setTab(target);
      setDialog(null);
      toast.success(restoring ? '복구 이력이 추가되었습니다.' : '백업 이력이 추가되었습니다.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = isBackup
    ? ['백업 이름', '유형', '용량', '상태', '백업 일시', '실행자']
    : ['백업 이름', '유형', '상태', '복구 일시', '실행자'];
  return (
    <section aria-label="데이터 백업 및 복구" className="space-y-6">
      <nav aria-label="백업 및 복구 메뉴" className="overflow-x-auto border-b border-border">
        <div className="flex h-12 min-w-max items-end gap-4 sm:gap-7">
          {[
            { key: 'backups', label: '백업 이력' },
            { key: 'restores', label: '복구 이력' },
            { key: 'settings', label: '자동 백업 설정' },
          ].map(item => (
            <button
              key={item.key}
              type="button"
              aria-pressed={tab === item.key}
              onClick={() => setTab(item.key)}
              className={`relative flex h-12 shrink-0 cursor-pointer items-center justify-center px-1 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary ${item.key === 'settings' ? 'ml-auto' : ''} ${tab === item.key ? 'text-primary' : 'text-muted hover:text-primary'}`}
            >
              {item.label}
              {tab === item.key && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-0.5 bg-primary"
                />
              )}
            </button>
          ))}
        </div>
      </nav>
      {tab === 'settings' && (
        <section
          aria-labelledby="automatic-backup-title"
          className="rounded-2xl border border-border bg-surface p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 id="automatic-backup-title" className="text-base font-semibold">
                    자동 백업 설정
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${settings.enabled ? 'text-success' : 'text-muted'}`}
                  >
                    {settings.enabled ? '사용 중' : '사용 안 함'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted">
                  설정한 일정에 따라 시스템 데이터를 자동으로 백업합니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`${secondaryButtonClass} ml-auto`}
            >
              설정 변경
            </button>
          </div>
          <dl className="grid gap-3 pt-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: '백업 주기', value: backupCycleLabel(settings) },
              { label: '백업 시간', value: settings.time },
              { label: '보관 기간', value: `${settings.retention}일` },
              {
                label: '다음 백업 예정',
                value: formatBackupDate(nextBackupAt(settings)),
                upcoming: true,
              },
            ].map(({ label, value, upcoming }) => (
              <div
                key={label}
                className={`min-w-0 rounded-xl p-4 ${upcoming && settings.enabled ? 'bg-soft-blue' : 'bg-background'}`}
              >
                <dt className="text-xs text-muted">{label}</dt>
                <dd
                  className={`mt-3 break-words font-semibold tabular-nums ${upcoming ? 'text-base' : 'text-xl'} ${upcoming && settings.enabled ? 'text-primary' : 'text-text'}`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div hidden={tab === 'settings'} className="space-y-6">
        <ListFilterBar
          value={view.searchInput}
          onValueChange={value => changeView({ searchInput: value })}
          onSearch={value => changeView({ query: value, page: 1 })}
          onReset={() => setViews(previous => ({ ...previous, [tab]: newView() }))}
          searchLabel="백업 이름 검색"
          showSearchLabel={false}
          placeholder="백업 이름 검색"
          onAdd={
            isBackup
              ? () => {
                  if (operationRunning) toast.info('진행 중인 작업이 완료된 후 실행해 주세요.');
                  else setDialog({ type: 'backup' });
                }
              : undefined
          }
          addLabel="백업 실행"
          addIcon={null}
          filters={[
            {
              key: 'type',
              label: '백업 유형',
              all: '전체 유형',
              options: [
                { value: 'auto', label: '자동' },
                { value: 'manual', label: '수동' },
              ],
            },
            {
              key: 'status',
              label: '작업 상태',
              all: '전체 상태',
              options: Object.entries(isBackup ? statusDetails : restoreStatuses).map(
                ([value, item]) => ({
                  value,
                  label: item.label,
                })
              ),
            },
            {
              key: 'period',
              label: '조회 기간',
              all: '전체 기간',
              options: ['7', '30', '90'].map(value => ({ value, label: `최근 ${value}일` })),
            },
          ].map(filter => (
            <CustomDropdown
              key={filter.key}
              ariaLabel={filter.label}
              value={view[filter.key]}
              onChange={value => changeView({ [filter.key]: value, page: 1 })}
              options={[{ value: '', label: filter.all }, ...filter.options]}
              className="w-full shrink-0 sm:w-28"
            />
          ))}
        />

        <div
          ref={containerRef}
          className="overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div
            data-table-list-header
            className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"
          >
            <p role="status" className="text-sm text-muted">
              전체{' '}
              <span className="font-semibold text-primary">
                {filtered.length.toLocaleString('ko-KR')}
              </span>
              개
            </p>
            <span className="text-xs text-muted">페이지당 {rowsPerPage}개</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 table-fixed text-left text-sm">
              <caption className="sr-only">{isBackup ? '백업 이력' : '복구 이력'}</caption>
              <colgroup>
                {(isBackup
                  ? ['32%', '10%', '13%', '13%', '21%', '11%']
                  : ['36%', '12%', '15%', '24%', '13%']
                ).map((width, index) => (
                  <col key={index} style={{ width }} />
                ))}
              </colgroup>
              <thead className="bg-background text-muted">
                <tr>
                  {columns.map(label => (
                    <th
                      key={label}
                      scope="col"
                      className="border-b border-border px-5 py-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(record => (
                  <tr
                    key={record.id}
                    data-table-row
                    onClick={event => {
                      if (!event.target.closest('button'))
                        setDialog({ type: 'detail', id: record.id, kind: tab });
                    }}
                    className="cursor-pointer hover:bg-background"
                  >
                    <td className="break-all px-5 py-3 font-medium">
                      <button
                        type="button"
                        className="cursor-pointer text-left hover:text-primary"
                        aria-label={`${record.name} ${isBackup ? '백업' : '복구'} 상세 보기`}
                        onClick={() => setDialog({ type: 'detail', id: record.id, kind: tab })}
                      >
                        {record.name}
                      </button>
                    </td>
                    <td className="px-5 py-3">{record.type === 'auto' ? '자동' : '수동'}</td>
                    {isBackup && (
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        {record.size === null ? '—' : formatFileSize(record.size)}
                      </td>
                    )}
                    <td className="px-5 py-3">
                      <BackupStatus
                        status={record.status}
                        kind={isBackup ? 'backups' : 'restores'}
                      />
                    </td>
                    <td className="px-5 py-3 text-xs whitespace-nowrap tabular-nums">
                      {formatBackupDate(record.createdAt)}
                    </td>
                    <td className="break-words px-5 py-3">{record.actor}</td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={columns.length} className="py-16 text-center text-muted">
                      <Archive
                        size={28}
                        className="mx-auto mb-3 text-disabled"
                        aria-hidden="true"
                      />
                      검색 조건에 맞는 {isBackup ? '백업' : '복구'} 이력이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <FixedPaginationBar
          currentPage={page}
          totalPages={totalPages}
          onPageChange={value => changeView({ page: value })}
          reserveHeight={reserveHeight}
        />
      </div>

      {settingsOpen && (
        <BackupSettingsDialog
          settings={settings}
          onSave={saveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {dialog?.type === 'backup' && (
        <ManualBackupDialog
          onClose={() => setDialog(null)}
          onSubmit={execute}
          busy={busy}
          initialMemo={dialog.memo}
        />
      )}
      {dialog?.type === 'restore' && selected && (
        <BackupRestoreDialog
          record={selected}
          onCancel={() => setDialog(null)}
          onConfirm={execute}
          busy={busy}
        />
      )}
      {dialog?.type === 'detail' && selected && (
        <BackupDetailDialog
          record={selected}
          kind={dialog.kind}
          onClose={() => setDialog(null)}
          operationRunning={operationRunning}
          deleteReason={deleteReason}
          onRestore={() => setDialog({ type: 'restore', id: selected.id, kind: 'backups' })}
          onRetry={() => setDialog({ type: 'backup', memo: selected.memo })}
          onDelete={() => setDialog({ type: 'delete', id: selected.id, kind: 'backups' })}
        />
      )}
      {dialog?.type === 'delete' && selected && (
        <BackupDeleteDialog
          record={selected}
          deleteReason={deleteReason}
          busy={busy}
          onCancel={() => setDialog({ type: 'detail', id: selected.id, kind: 'backups' })}
          onConfirm={async () => {
            if (busy) return;
            setBusy(true);
            try {
              await deleteBackup(selected.id);
              setDialog(null);
              toast.success('백업이 삭제되었습니다.');
            } catch (error) {
              toast.error(error.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </section>
  );
}
