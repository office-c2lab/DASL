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
