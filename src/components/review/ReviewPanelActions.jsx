import { useId } from 'react';
import { secondaryButtonClass } from '../buttons/buttonStyles';
import { getReviewMode, getReviewSubmitLabel } from './reviewUiState';

export default function ReviewPanelActions({
  formId,
  registered,
  editing,
  pending,
  onEdit,
  onCancel,
  disabled = false,
  message = '',
  label = '검토 작업',
  compact = false,
  kind = 'review',
}) {
  const messageId = useId();
  const mode = getReviewMode({ registered, editing });
  return (
    <footer aria-label={label} className="shrink-0 border-t border-border bg-surface px-5 py-3">
      {message && (
        <p id={messageId} role="alert" className="mb-2 text-xs leading-5 text-text">
          {message}
        </p>
      )}
      <div className={`flex gap-2 ${compact ? 'justify-end' : ''}`}>
        {(mode === 'edit' || (mode === 'create' && pending)) && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={disabled}
            className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:text-disabled`}
          >
            {mode === 'edit' ? '수정 취소' : '작성 취소'}
          </button>
        )}
        <button
          key={mode === 'view' ? 'edit' : 'submit'}
          type={mode === 'view' ? 'button' : 'submit'}
          form={mode === 'view' ? undefined : formId}
          onClick={
            mode === 'view'
              ? event => {
                  // 편집 상태 전환으로 버튼이 바뀌어도 같은 클릭이 제출로 이어지지 않게 한다.
                  event.preventDefault();
                  onEdit?.();
                }
              : undefined
          }
          disabled={disabled}
          aria-describedby={message ? messageId : undefined}
          className={`inline-flex h-9 ${compact ? 'w-auto' : 'w-full'} cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-surface transition-colors hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled`}
        >
          {getReviewSubmitLabel(mode, kind)}
        </button>
      </div>
    </footer>
  );
}
