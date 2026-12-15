import { Link } from 'react-router-dom';
import { primaryButtonClass } from '../../../components/buttons/buttonStyles';
import { getStudentMissionDestination } from '../../../routes/studentMissionNavigation';

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export default function StudentResultCard({ mission }) {
  const reviewed = mission.status === 'reviewed';
  const hasFeedback = reviewed && Boolean(mission.feedback?.content?.trim());
  const submittedDate = new Date(mission.submittedAt);
  const dateParts = Number.isNaN(submittedDate.getTime())
    ? null
    : Object.fromEntries(
        dateFormatter.formatToParts(submittedDate).map(part => [part.type, part.value])
      );

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-muted">{mission.category}</span>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 font-medium ${reviewed ? 'bg-success/5 text-success' : 'bg-soft-blue text-primary'}`}
        >
          {reviewed ? '검토 완료' : '제출 완료'}
        </span>
      </div>
      <h2 className="mt-3 text-base leading-6 font-semibold text-text">{mission.title}</h2>
      <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted">{mission.description}</p>
      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <dt className="shrink-0 text-muted">담당 교수자</dt>
          <dd className="text-right text-text">{mission.professor}</dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="shrink-0 text-muted">제출 일시</dt>
          <dd className="text-right text-text">
            {dateParts ? (
              <time dateTime={mission.submittedAt}>
                {dateParts.month}.{dateParts.day} {dateParts.hour}:{dateParts.minute}
              </time>
            ) : (
              '미등록'
            )}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-3">
          <dt className="shrink-0 text-muted">교수자 피드백</dt>
          <dd className="text-right text-sm">
            {hasFeedback ? (
              <Link
                to={getStudentMissionDestination(mission.id, 'feedback').to}
                className="inline-flex items-center gap-1.5 text-primary hover:text-deep-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-label={`${mission.title} 교수자 피드백 보기`}
              >
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
                피드백 등록
              </Link>
            ) : (
              <span className="text-disabled">등록된 피드백 없음</span>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-auto pt-5">
        <div className="border-t border-border pt-5">
          <Link
            to={getStudentMissionDestination(mission.id, 'result').to}
            className={`${primaryButtonClass} w-full`}
            aria-label={`${mission.title} 실습 결과 보기`}
          >
            실습 결과 보기
          </Link>
        </div>
      </div>
    </article>
  );
}
