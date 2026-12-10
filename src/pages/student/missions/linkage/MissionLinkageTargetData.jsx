import { Circle, CircleCheck } from 'lucide-react';
import MissionSourceData from '../shared/MissionSourceData';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';
import { isStudentGeneratedDataset } from '../dataset/studentGeneratedDatasets';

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
  const groups = [
    {
      title: '실습 데이터셋',
      entries: entries.filter(
        entry =>
          entry.dataset.origin !== 'linkage-reference' && !isStudentGeneratedDataset(entry.dataset)
      ),
    },
    {
      title: '연계용 데이터셋',
      entries: entries.filter(entry => entry.dataset.origin === 'linkage-reference'),
    },
    {
      title: '나의 생성 데이터셋',
      entries: entries.filter(entry => isStudentGeneratedDataset(entry.dataset)),
    },
  ].filter(group => group.entries.length);
  const preview = inputs.find(input => input.id === previewId) ?? inputs[0];
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 pt-4">
      <p aria-live="polite" className="sr-only">
        {selectedCount}개 데이터셋 선택
      </p>
      <fieldset className="min-w-0 shrink-0 overflow-x-auto overscroll-contain p-1">
        <legend className="sr-only">전처리 완료 데이터와 제공 연계용 데이터셋 선택</legend>
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns:
              groups
                .map(group => `minmax(${group.entries.length * 12}rem, ${group.entries.length}fr)`)
                .join(' ') || '1fr',
          }}
        >
          {groups.map((group, index) => (
            <section
              key={group.title}
              aria-label={group.title}
              className={`min-w-0 ${index ? 'border-l border-border pl-3' : ''}`}
            >
              <h2 className="mb-3 text-sm font-semibold text-text">{group.title} </h2>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${group.entries.length}, minmax(0,1fr))` }}
              >
                {group.entries.map(entry => {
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
                      <span className={`text-xs ${allowed ? 'text-muted' : 'text-disabled'}`}>
                        {(input?.rows.length ?? dataset.rowCount).toLocaleString()}행 ·{' '}
                        {input?.columns.length ?? dataset.columnCount}열
                      </span>
                      <span className={`text-xs ${allowed ? 'text-primary' : 'text-disabled'}`}>
                        {!allowed
                          ? '전처리 미완료'
                          : dataset.origin === 'linkage-reference'
                            ? '연계 가능'
                            : '전처리 완료'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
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
