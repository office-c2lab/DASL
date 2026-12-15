import { FileText, MessageCircle } from 'lucide-react';

export default function MissionSubmissionEmptyState({ pending = false }) {
  const Icon = pending ? MessageCircle : FileText;
  return (
    <div
      role="status"
      className="flex min-h-80 flex-1 flex-col items-center justify-center px-5 py-12 text-center"
    >
      <span className="mb-5 flex size-14 items-center justify-center rounded-full bg-soft-blue text-disabled">
        <Icon size={22} aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-text">
        {pending ? '교수자가 실습 결과를 검토할 예정입니다.' : '아직 제출한 결과물이 없습니다.'}
      </p>
      <p className="mt-3 text-sm leading-6 text-muted">
        {pending
          ? '검토가 완료되면 이곳에서 피드백을 확인할 수 있습니다.'
          : '보고서를 작성하고 최종 결과물을 제출해 주세요.'}
      </p>
    </div>
  );
}
