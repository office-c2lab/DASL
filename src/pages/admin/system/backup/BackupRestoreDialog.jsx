import { useId, useState } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import PasswordField from '../../../../components/forms/PasswordField';
import BackupDialog from './BackupDialog';
import { backupTargets, formatBackupDate } from './backupData';
import { formatFileSize } from '../../datasets/datasetData';

export default function BackupRestoreDialog({ record, onCancel, onConfirm, busy }) {
  const id = useId();
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const targets = record.targets ?? backupTargets;
  const allTargets =
    backupTargets.every(target => targets.includes(target)) &&
    targets.length === backupTargets.length;
  const canSubmit = password.trim().length > 0 && agreed;
  return (
    <BackupDialog
      title="데이터 복구"
      wide
      confirmation
      busy={busy}
      onClose={onCancel}
      onSubmit={() => {
        if (canSubmit) onConfirm({ password, confirmed: agreed });
      }}
      actionLabel="복구 실행"
      actionDisabled={!canSubmit}
    >
      <p>선택한 백업 시점으로 시스템 데이터를 복구합니다.</p>
      <dl className="space-y-3 rounded-xl bg-background p-4">
        {[
          ['백업 이름', record.name],
          ['복구 시점', formatBackupDate(record.startedAt ?? record.createdAt, true)],
          ['백업 용량', record.size == null ? '—' : formatFileSize(record.size)],
          ['복구 대상', allTargets ? '전체 시스템 데이터' : targets.join(', ') || '—'],
          ...(record.contents
            ? [
                ['사용자', `${record.contents.users}명`],
                [
                  '데이터셋 · 버전',
                  `${record.contents.datasets}개 · ${record.contents.versions}개`,
                ],
              ]
            : []),
        ].map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 break-words text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section
        id={`${id}-warnings`}
        aria-labelledby={`${id}-warnings-title`}
        className="rounded-xl border border-border p-4"
      >
        <h3
          id={`${id}-warnings-title`}
          className="mb-3 flex items-center gap-2 font-medium text-error"
        >
          <TriangleAlert size={17} aria-hidden="true" />
          복구 시 주의사항
        </h3>
        <ul className="divide-y divide-border">
          {[
            '백업 시점 이후에 생성되거나 변경된 데이터가 손실될 수 있습니다.',
            '복구 중에는 플랫폼 사용이 일시적으로 제한됩니다.',
            '복구 전 현재 시스템 데이터는 자동으로 백업됩니다.',
          ].map(warning => (
            <li key={warning} className="py-4 first:pt-0 last:pb-0">
              {warning}
            </li>
          ))}
        </ul>
      </section>
      <PasswordField
        name="restore-password"
        label="관리자 비밀번호 확인"
        required
        autoComplete="current-password"
        placeholder="현재 비밀번호를 입력해 주세요."
        onChange={event => setPassword(event.target.value)}
      />
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          required
          checked={agreed}
          onChange={event => setAgreed(event.target.checked)}
          aria-describedby={`${id}-warnings`}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          <Check size={14} className={agreed ? 'text-surface' : 'invisible'} />
        </span>
        <span>위 주의사항을 확인했으며 데이터 복구에 동의합니다.</span>
      </label>
    </BackupDialog>
  );
}
