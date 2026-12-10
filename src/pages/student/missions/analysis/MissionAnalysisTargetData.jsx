import { Circle, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import MissionSourceData from '../shared/MissionSourceData';
import CustomDropdown from '../../../../components/dropdown/CustomDropdown';

export default function MissionAnalysisTargetData({
  targets,
  selected,
  onSelect,
  previewId,
  onPreview,
}) {
  const listRef = useRef(null);
  const isReference = target => target.source.origin === 'linkage-reference';
  const groups = [
    {
      title: '실습 데이터셋',
      targets: targets.filter(target => target.kind !== 'linked' && !isReference(target)),
    },
    { title: '연계용 데이터셋', targets: targets.filter(isReference) },
    {
      title: '나의 생성 데이터셋',
      targets: targets.filter(target => target.kind === 'linked' && !isReference(target)),
    },
  ].filter(group => group.targets.length);
  const preview = targets.find(target => target.id === previewId) ?? targets[0];
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector('input:checked')?.closest('label');
    if (!active) return;
    const bounds = list.getBoundingClientRect();
    const card = active.getBoundingClientRect();
    if (card.right > bounds.right) list.scrollLeft += card.right - bounds.right + 4;
    else if (card.left < bounds.left) list.scrollLeft += card.left - bounds.left - 4;
  }, [selected?.id, targets.length]);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 pt-4">
      <fieldset ref={listRef} className="min-w-0 shrink-0 overflow-x-auto overscroll-contain p-1">
        <legend className="sr-only">분석 대상 데이터셋 선택</legend>
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns:
              groups
                .map(group => `minmax(${group.targets.length * 12}rem, ${group.targets.length}fr)`)
                .join(' ') || '1fr',
          }}
        >
          {groups.map((group, index) => (
            <section
              key={group.title}
              aria-label={group.title}
              className={`min-w-0 ${index ? 'border-l border-border pl-3' : ''}`}
            >
              <h2 className="mb-3 text-sm font-semibold text-text">{group.title}</h2>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${group.targets.length}, minmax(0,1fr))` }}
              >
                {group.targets.map(target => {
                  const active = selected?.id === target.id;
                  const Icon = active ? CircleCheck : Circle;
                  return (
                    <label
                      key={target.id}
                      className={`relative flex h-24 min-w-0 cursor-pointer flex-col justify-between rounded-xl border p-3 focus-within:outline-2 focus-within:outline-primary ${active ? 'border-primary bg-soft-blue' : 'border-border bg-surface hover:bg-background'}`}
                    >
                      <input
                        type="radio"
                        name="analysis-target"
                        aria-label={target.name}
                        checked={active}
                        onChange={() => onSelect(target)}
                        className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                      />
                      <span className="flex w-full items-center justify-between gap-2">
                        <span
                          title={[target.name, target.sourceNames?.join(' + ')]
                            .filter(Boolean)
                            .join('\n')}
                          className="min-w-0 truncate text-sm font-medium text-text"
                        >
                          {target.name}
                        </span>
                        <Icon
                          size={13}
                          aria-hidden="true"
                          className={`shrink-0 ${active ? 'text-primary' : 'fill-disabled text-disabled'}`}
                        />
                      </span>
                      <span className="block text-xs text-muted">
                        {target.source.rows.length.toLocaleString()}행 ·{' '}
                        {target.source.columns.length}열
                      </span>
                      <span>
                        <span
                          className={`text-xs ${target.kind === 'linked' ? 'text-primary' : 'text-muted'}`}
                        >
                          {target.kind === 'linked' ? '연계 데이터' : '제공 데이터'}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </fieldset>
      {preview && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 border-t border-border pt-4">
          <div
            aria-label="분석 데이터 미리보기 선택"
            className="flex min-w-0 shrink-0 items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1 sm:max-w-72">
              <CustomDropdown
                ariaLabel="미리보기 데이터셋"
                value={preview.id}
                options={targets.map(target => ({ value: target.id, label: target.name }))}
                onChange={onPreview}
                floating
              />
            </div>
            <p className="shrink-0 text-xs text-muted tabular-nums">
              {preview.source.rows.length.toLocaleString()}행 · {preview.source.columns.length}열
            </p>
          </div>
          <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
            <MissionSourceData
              datasetName={preview.name}
              dataLabel="분석 대상 데이터"
              source={preview.source}
            />
          </div>
        </div>
      )}
    </div>
  );
}
