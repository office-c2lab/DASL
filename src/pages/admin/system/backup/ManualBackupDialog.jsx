import { useEffect, useId, useState } from 'react';
import { Check } from 'lucide-react';
import BackupDialog from './BackupDialog';
import { backupTargets, makeBackupName } from './backupData';

export default function ManualBackupDialog({ onClose, onSubmit, busy, initialMemo = '' }) {
  const id = useId();
  const [name, setName] = useState(() => makeBackupName());
  const [memo, setMemo] = useState(initialMemo);

  useEffect(() => {
    if (busy) return undefined;
    const timer = setInterval(() => setName(makeBackupName()), 1000);
    return () => clearInterval(timer);
  }, [busy]);

  return (
    <BackupDialog
      title="백업 실행"
      wide
      onClose={onClose}
      onSubmit={() => onSubmit({ memo })}
      actionLabel="백업 실행"
      busy={busy}
    >
      <div>
        <label htmlFor={`${id}-name`} className="mb-2 block font-medium text-muted">
          백업 이름
        </label>
        <input
          id={`${id}-name`}
          value={name}
          readOnly
          aria-describedby={`${id}-name-help`}
          className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-muted focus:outline-2 focus:outline-primary"
        />
        <p id={`${id}-name-help`} className="mt-2 text-xs text-muted">
          백업 이름은 실행 시점을 기준으로 자동 생성됩니다.
        </p>
      </div>
      <div role="group" aria-labelledby={`${id}-targets`}>
        <p id={`${id}-targets`} className="mb-2 font-medium text-muted">
          백업 대상
        </p>
        <ul className="space-y-3 rounded-xl bg-background p-4">
          {backupTargets.map(target => (
            <li key={target} className="flex items-start gap-2">
              <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{target}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <label htmlFor={`${id}-memo`} className="mb-2 block font-medium text-muted">
          메모 <span className="font-normal">(선택)</span>
        </label>
        <textarea
          id={`${id}-memo`}
          value={memo}
          onChange={event => setMemo(event.target.value)}
          rows={3}
          placeholder="백업 목적 또는 참고사항을 입력해 주세요."
          className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm placeholder:text-disabled focus:border-primary focus:outline-2 focus:outline-primary"
        />
      </div>
    </BackupDialog>
  );
}
