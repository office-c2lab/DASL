import {
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../../components/buttons/buttonStyles';

export default function MissionPreprocessingActions({
  completed,
  editing,
  disabled,
  saveDisabled,
  disabledReason,
  onComplete,
  onEdit,
  onCancelEdit,
}) {
  return (
    <section aria-label="전처리 결과 작업" className="space-y-3">
      <p role="status" className="text-xs leading-5 text-muted">
        {disabledReason ||
          (completed
            ? '작업을 변경하려면 전처리 수정을 눌러 주세요.'
            : editing
              ? '변경된 결과를 확인한 뒤 전처리를 완료해 주세요.'
              : '적용 결과를 확인한 뒤 전처리를 완료해 주세요.')}
      </p>
      <div className="flex flex-wrap gap-2">
        {editing && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={disabled}
            className={`${secondaryButtonClass} flex-1 disabled:cursor-not-allowed disabled:text-disabled`}
          >
            수정 취소
          </button>
        )}
        <button
          type="button"
          onClick={completed ? onEdit : onComplete}
          disabled={completed ? disabled : saveDisabled}
          className={`${primaryButtonClass} flex-1`}
        >
          {completed ? '전처리 수정' : '전처리 완료'}
        </button>
      </div>
    </section>
  );
}
