import BackupDialog from '../backup/BackupDialog';
import { formatLogDate, logResults } from './systemLogData';

export default function SystemLogDetailDialog({ record, onClose }) {
  const result = logResults[record.result];
  return (
    <BackupDialog title="로그 상세 정보" onClose={onClose} wide>
      <dl className="divide-y divide-border">
        {[
          ['로그 ID', record.id],
          ['발생 일시', formatLogDate(record.occurredAt, true)],
          ['사용자 이름', record.name],
          ['사용자 ID', record.username],
          ['역할', record.role === '시스템' ? '—' : record.role],
          ['IP 주소', record.ip],
          ['로그 구분', record.category],
          ['작업 내용', record.action],
          [
            '처리 결과',
            <span key="result" className={result.className}>
              {result.label}
            </span>,
          ],
        ].map(([label, value]) => (
          <div key={label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 py-3 first:pt-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section aria-label="상세 내용">
        <h3 className="mb-2 font-semibold">상세 내용</h3>
        <dl className="divide-y divide-border rounded-xl bg-background px-4">
          {record.details.map(detail => (
            <div key={detail.label} className="py-3">
              <dt className="mb-2 text-xs text-muted">{detail.label}</dt>
              <dd className="break-words text-sm">
                {detail.text ?? (
                  <>
                    <span className="text-muted">{detail.before}</span>
                    <span className="mx-2 text-muted">→</span>
                    <span className="font-medium text-primary">{detail.after}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </BackupDialog>
  );
}
