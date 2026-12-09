import { primaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function StudentFeedbackCard({ mission, onOpen }) {
  const reviewedAt = mission.feedback?.reviewedAt;
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs">
        <span className="text-muted">{mission.category}</span>
        <span className="shrink-0 rounded-full bg-soft-blue px-2.5 py-1 font-medium text-primary">
          검토 완료
        </span>
      </div>
      <h2 className="text-base leading-6 font-semibold text-text">{mission.title}</h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">담당 교수자</dt>
          <dd className="text-text">{mission.professor}</dd>
        </div>
        {[
          ['제출 일시', mission.submittedAt],
          ['검토 일시', reviewedAt],
        ].map(([label, date]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className="text-text">
              {date ? (
                <time dateTime={date}>
                  {new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' })
                    .format(new Date(date))
                    .replaceAll('-', '.')}
                </time>
              ) : (
                '미등록'
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 border-t border-border pt-5">
        <h3 className="mb-3 text-base font-semibold text-text">교수자 검토 의견</h3>
        <p className="line-clamp-3 text-sm leading-5 wrap-anywhere text-muted">
          {(mission.feedback?.content || '등록된 검토 의견이 없습니다.').replace(/\s+/g, ' ')}
        </p>
      </div>
      <div className="mt-auto pt-3">
        <button type="button" onClick={onOpen} className={`${primaryButtonClass} w-full`}>
          피드백 확인
        </button>
      </div>
    </article>
  );
}
