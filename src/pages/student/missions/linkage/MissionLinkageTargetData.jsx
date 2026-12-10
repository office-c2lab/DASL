import { Circle, CircleCheck } from 'lucide-react';
import MissionSourceData from '../shared/MissionSourceData';
import { isStudentGeneratedDataset } from '../dataset/studentGeneratedDatasets';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';

export default function MissionLinkageTargetData({
  entries,
  inputs,
  previewId,
  onPreview,
  onToggle,
  disabled,
  loading,
  error,
  retry,
}) {
  const selectedCount = entries.filter(entry => entry.selected).length;
  const hasPreparedDataset = entries.some(
    entry => entry.allowed && entry.dataset.origin !== 'linkage-reference'
  );
  const preview = inputs.find(input => input.id === previewId) ?? inputs[0];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 pt-4">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">연계 대상 데이터셋</h2>
        <p aria-live="polite" className="text-xs text-muted">
          <span className="font-medium text-primary">{selectedCount}개</span> 데이터셋 선택
        </p>
      </div>
      <p className="shrink-0 text-sm leading-6 text-pretty break-keep text-muted">
        {hasPreparedDataset
          ? '전처리를 완료한 실습 데이터와 연계용 샘플을 선택하세요. 샘플은 별도 전처리 없이 사용할 수 있습니다.'
          : '실습 데이터 1개의 전처리를 먼저 완료해 주세요. 연계용 샘플은 별도로 전처리하지 않아도 됩니다.'}
      </p>
      <fieldset className="min-w-0 shrink-0 overflow-x-auto overscroll-contain p-1">
        <legend className="sr-only">전처리 완료 데이터와 제공 연계용 샘플 선택</legend>
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${entries.length || 1}, minmax(12rem,1fr))` }}
        >
          {entries.map(entry => {
            const { dataset, allowed, reason, selected } = entry;
            const input = inputs.find(item => item.id === dataset.id);
            const Icon = selected ? CircleCheck : Circle;
            const locked = disabled || loading || !allowed;
            return (
              <label
                key={dataset.id}
                title={!allowed ? reason : undefined}
                className={`relative flex h-24 min-w-0 flex-col justify-between rounded-xl border p-3 focus-within:outline-2 focus-within:outline-primary ${locked ? 'cursor-not-allowed' : 'cursor-pointer'} ${!allowed ? 'border-border bg-border text-disabled' : selected ? 'border-primary bg-soft-blue text-text' : 'border-border bg-surface text-text'}`}
              >
                <input
                  type="checkbox"
                  aria-label={dataset.name}
                  checked={selected}
                  disabled={locked}
                  onChange={event => onToggle(dataset, event.target.checked)}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
                <span className="flex w-full items-center justify-between gap-2">
                  <span title={dataset.name} className="min-w-0 truncate text-sm font-medium">
                    {dataset.name}
                  </span>
                  <Icon
                    size={13}
                    aria-hidden="true"
                    className={`shrink-0 ${selected ? 'text-primary' : 'fill-disabled text-disabled'}`}
                  />
                </span>
                <span className="text-xs text-muted">
                  {(input?.rows.length ?? dataset.rowCount).toLocaleString()}행 ·{' '}
                  {input?.columns.length ?? dataset.columnCount}열
                </span>
                <span className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={
                      dataset.origin === 'linkage-reference' || isStudentGeneratedDataset(dataset)
                        ? 'text-primary'
                        : 'text-muted'
                    }
                  >
                    {dataset.origin === 'linkage-reference'
                      ? '연계용 샘플'
                      : isStudentGeneratedDataset(dataset)
                        ? '연계 데이터'
                        : '실습 데이터'}
                  </span>
                  {!allowed && <span className="text-disabled">전처리 미완료</span>}
                </span>
              </label>
            );
          })}
          {!entries.length && (
            <p className="py-8 text-sm text-muted">배정된 데이터셋이 없습니다.</p>
          )}
        </div>
      </fieldset>
      <div className="flex min-h-0 flex-1 flex-col gap-3 border-t border-border pt-4">
        {preview && (
          <div
            aria-label="연계 데이터 미리보기 선택"
            className="flex min-w-0 shrink-0 items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1 sm:max-w-72">
              <CustomDropdown
                ariaLabel="미리보기 데이터셋"
                value={preview.id}
                options={inputs.map(input => ({ value: input.id, label: input.name }))}
                onChange={onPreview}
                floating
              />
            </div>
            <p className="shrink-0 text-xs text-muted tabular-nums">
              {preview.rows.length.toLocaleString()}행 · {preview.columns.length}열
            </p>
          </div>
        )}
        {loading || error ? (
          <MissionSourceData
            datasetName="연계"
            dataLabel="연계 대상 데이터"
            source={{ loading, error, retry }}
          />
        ) : preview ? (
          <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
            <MissionSourceData
              datasetName={preview.name}
              dataLabel="연계 대상 데이터"
              source={preview}
            />
          </div>
        ) : (
          <p role="status" className="py-12 text-center text-sm text-muted">
            전처리가 완료된 데이터셋을 선택해 주세요.
          </p>
        )}
      </div>
    </div>
  );
}
