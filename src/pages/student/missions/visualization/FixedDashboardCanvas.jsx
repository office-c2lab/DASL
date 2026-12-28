import { ArrowUp, ArrowDown, Settings2, Trash2, ChartColumn } from 'lucide-react';
import MissionDashboardWidget from './MissionDashboardWidget';
import { getFixedDashboardRegions } from './fixedDashboard';

export default function FixedDashboardCanvas({
  dashboard,
  runs,
  readOnly = true,
  onConfigure,
  onRemove,
  onMove,
}) {
  const editable = !readOnly && Boolean(onConfigure);
  const regions = getFixedDashboardRegions(dashboard.widgets);
  return (
    <div className="fixed-dashboard @container min-w-0 space-y-4">
      <header className="space-y-2 px-1 py-2">
        <h2 className="text-xl font-semibold leading-8 break-keep text-text">{dashboard.title}</h2>
        {dashboard.subtitle && <p className="text-sm text-muted">{dashboard.subtitle}</p>}
        {dashboard.description && (
          <p className="border-t border-border pt-3 text-sm leading-7 whitespace-pre-wrap wrap-anywhere text-muted">
            {dashboard.description}
          </p>
        )}
      </header>
      <div className="space-y-4">
        {regions.map(region => (
          <div key={region.id} className="grid min-w-0 items-start gap-4 @3xl:grid-cols-12">
            {region.items.map(({ widget, span }, index) => {
              const result = runs.find(run => run.id === widget.runId);
              const summary = region.id === 'summary';
              const table = region.id === 'table';
              return (
                <section
                  key={widget.id}
                  aria-label={widget.title}
                  className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface ${span} ${summary ? 'h-28' : table ? 'max-h-80' : 'h-80'}`}
                >
                  <header
                    className={`flex shrink-0 items-center justify-between gap-2 px-4 py-3 ${summary ? '' : 'min-h-14 border-b border-border'}`}
                  >
                    <h3 className="min-w-0 flex-1 text-sm font-semibold leading-6 text-text line-clamp-2">
                      {widget.title}
                    </h3>
                    {editable && (
                      <div
                        className={`flex shrink-0 items-center gap-1 ${summary ? 'absolute right-2 bottom-2 rounded-lg bg-surface' : ''}`}
                      >
                        {[
                          [-1, ArrowUp, '위로', index === 0],
                          [1, ArrowDown, '아래로', index === region.items.length - 1],
                        ].map(([direction, Icon, label, disabled]) => (
                          <button
                            key={direction}
                            type="button"
                            aria-label={`${widget.title} ${label} 이동`}
                            disabled={disabled || !onMove}
                            onClick={() => onMove(widget.id, direction)}
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
                          >
                            <Icon size={14} aria-hidden="true" />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => onConfigure(widget.id)}
                          aria-label={`${widget.title} 시각화 설정`}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-soft-blue hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          <Settings2 size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={!onRemove}
                          onClick={() => onRemove(widget.id)}
                          aria-label={`${widget.title} 시각화 제거`}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg text-error hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-error"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </header>
                  <div
                    className={`min-h-0 min-w-0 flex-1 px-4 pb-4 ${summary ? 'flex items-center' : table ? 'flex flex-col pt-4' : 'pt-4'}`}
                  >
                    <MissionDashboardWidget widget={widget} run={result} />
                  </div>
                </section>
              );
            })}
          </div>
        ))}
      </div>
      {!dashboard.widgets.length && (
        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface p-6 text-center">
          <ChartColumn size={30} className="text-disabled" aria-hidden="true" />
          <p className="text-sm font-medium text-text">표시할 분석 결과를 선택해 주세요.</p>
          <p className="text-xs leading-6 text-muted">
            추가한 결과는 정해진 카드 레이아웃에 순서대로 배치됩니다.
          </p>
        </div>
      )}
    </div>
  );
}
