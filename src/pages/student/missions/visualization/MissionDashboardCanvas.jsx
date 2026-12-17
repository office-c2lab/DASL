import Tooltip from '../../../../components/tooltip/Tooltip';
import FixedDashboardCanvas from './FixedDashboardCanvas';
import { FIXED_DASHBOARD_DESIGN } from './fixedDashboard';
import { ListFilter, GripVertical, LayoutGrid } from 'lucide-react';
import GridLayout, { useContainerWidth } from 'react-grid-layout';
import { useCallback, useRef, useState } from 'react';
import 'react-grid-layout/css/styles.css';
import MissionDashboardWidget from './MissionDashboardWidget';
import MissionDashboardWidgetMenu from './MissionDashboardWidgetMenu';
import {
  getDashboardLayout,
  getDashboardResultDropSpec,
  DASHBOARD_RESULT_DRAG_TYPE,
  DASHBOARD_DROP_ITEM_ID,
  dashboardComponents,
  isDashboardComponent,
  hasDashboardAutoHeight,
} from './missionDashboard';
import './MissionDashboardCanvas.css';

function FreeformDashboardCanvas({
  dashboard,
  runs,
  selectedId,
  onSelect,
  onWidgetSettings,
  onWidgetDelete,
  onLayoutChange,
  onWidgetResize,
  draggedRunId,
  draggedComponentType,
  onDropResult,
  preview = false,
  readOnly = false,
}) {
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  const [textRows, setTextRows] = useState({});
  const [resizingId, setResizingId] = useState(null);
  const resizingRef = useRef(null);
  const onAutoHeight = useCallback(
    (id, h) => setTextRows(current => (current[id] === h ? current : { ...current, [id]: h })),
    []
  );
  const draggedRun = runs.find(run => run.id === draggedRunId);
  const draggedComponent = dashboardComponents.find(
    component => component.type === draggedComponentType
  );
  const canDrop = !preview && !readOnly && Boolean(draggedRun || draggedComponent);
  const dropSpec =
    draggedComponent ?? (draggedRun ? getDashboardResultDropSpec(draggedRun) : { w: 6, h: 9 });
  const layout = getDashboardLayout(dashboard).map(item => {
    const widget = dashboard.widgets.find(widget => widget.id === item.i);
    return hasDashboardAutoHeight(widget) && textRows[item.i] && resizingId !== item.i
      ? { ...item, h: textRows[item.i] }
      : item;
  });
  const dropAreaHeight = canDrop
    ? Math.max(
        288,
        layout.reduce((bottom, item) => Math.max(bottom, item.y + item.h), 0) * 36 + 324
      )
    : (preview || readOnly) && dashboard.widgets.length
      ? 0
      : 288;
  return (
    <div className={`flex flex-col gap-3 ${preview || readOnly ? '' : 'min-h-full'}`}>
      <div
        ref={containerRef}
        className={`relative min-w-0 rounded-xl ${dropAreaHeight ? 'min-h-72' : ''} ${canDrop ? 'outline-2 outline-dashed outline-primary outline-offset-2' : ''}`}
      >
        {mounted && (
          <GridLayout
            key={
              draggedRunId
                ? `result:${draggedRunId}`
                : draggedComponentType
                  ? `component:${draggedComponentType}`
                  : 'dashboard'
            }
            className="mission-dashboard-grid"
            style={{ minHeight: dropAreaHeight }}
            width={width}
            layout={layout}
            gridConfig={{ cols: 12, rowHeight: 24, margin: [12, 12], containerPadding: [0, 0] }}
            dragConfig={{
              enabled: !preview && !readOnly,
              handle: '.dashboard-widget-handle',
              allowMobileScroll: true,
            }}
            resizeConfig={{
              enabled: !preview && !readOnly,
              handles: ['se'],
              handleComponent: (axis, ref) => (
                <Tooltip
                  as="span"
                  ref={ref}
                  className={`react-resizable-handle react-resizable-handle-${axis} inline-flex items-center justify-center text-muted`}
                  content="드래그하여 위젯 크기 조절"
                >
                  <ListFilter size={14} className="-rotate-45 text-disabled" aria-hidden="true" />
                </Tooltip>
              ),
            }}
            onResizeStart={(_layout, _oldItem, item) => {
              resizingRef.current = item.i;
              setResizingId(item.i);
            }}
            onResizeStop={(nextLayout, oldItem, item) => {
              onWidgetResize?.(nextLayout, item.i, item.h !== oldItem.h);
              setResizingId(null);
              requestAnimationFrame(() => {
                resizingRef.current = null;
              });
            }}
            dropConfig={{
              enabled: canDrop,
              touchEnabled: false,
              defaultItem: { i: DASHBOARD_DROP_ITEM_ID, w: dropSpec.w, h: dropSpec.h },
              onDragOver: event => {
                if (!canDrop || !event.dataTransfer?.types.includes(DASHBOARD_RESULT_DRAG_TYPE))
                  return false;
                event.dataTransfer.dropEffect = 'copy';
                return { w: dropSpec.w, h: dropSpec.h };
              },
            }}
            onDrop={onDropResult}
            onLayoutChange={
              preview || readOnly
                ? undefined
                : layout => {
                    if (
                      !canDrop &&
                      !resizingRef.current &&
                      !layout.some(item => item.i === DASHBOARD_DROP_ITEM_ID)
                    )
                      onLayoutChange?.(layout);
                  }
            }
          >
            {dashboard.widgets.map(widget => (
              <section
                key={widget.id}
                aria-label={`${widget.title || '제목 없는'} 위젯`}
                onClick={preview ? undefined : () => onSelect(widget.id)}
                className={`relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border ${widget.type === 'divider' ? 'px-4 py-2' : 'p-4'} ${(preview || readOnly) && isDashboardComponent(widget.type) ? 'border-transparent' : `bg-surface ${!preview && selectedId === widget.id ? 'border-primary' : 'border-border'}`}`}
              >
                {preview || (readOnly && isDashboardComponent(widget.type)) ? (
                  !isDashboardComponent(widget.type) && (
                    <h3 className="mb-3 flex min-h-7 shrink-0 items-center text-sm font-medium text-text">
                      {widget.title}
                    </h3>
                  )
                ) : (
                  <div
                    className={`${isDashboardComponent(widget.type) ? (widget.type === 'divider' ? 'absolute top-1 right-2' : 'absolute top-2 right-2') : 'mb-3'} z-10 flex shrink-0 items-center gap-1`}
                  >
                    <button
                      type="button"
                      aria-pressed={selectedId === widget.id}
                      onClick={() => onSelect(widget.id)}
                      className={`dashboard-widget-handle flex min-w-0 flex-1 items-center justify-between gap-2 rounded-sm text-left text-sm font-medium text-text focus-visible:outline-2 focus-visible:outline-primary ${readOnly ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
                    >
                      <span
                        className={
                          isDashboardComponent(widget.type) ? 'sr-only' : 'min-w-0 truncate'
                        }
                      >
                        {widget.title || '제목 없는 위젯'}
                      </span>
                      <GripVertical
                        size={15}
                        aria-hidden="true"
                        className="shrink-0 text-disabled"
                      />
                    </button>
                    <MissionDashboardWidgetMenu
                      title={widget.title || '제목 없는 위젯'}
                      readOnly={readOnly}
                      onConfigure={() => onWidgetSettings(widget.id)}
                      onDelete={() => onWidgetDelete(widget.id)}
                    />
                  </div>
                )}
                <div className="min-h-0 flex-1">
                  <MissionDashboardWidget
                    widget={widget}
                    run={runs.find(run => run.id === widget.runId)}
                    onAutoHeight={onAutoHeight}
                  />
                </div>
              </section>
            ))}
          </GridLayout>
        )}
        {!dashboard.widgets.length && (
          <div
            className={`pointer-events-none absolute inset-0 flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-5 py-10 text-center ${canDrop ? 'bg-soft-blue/30' : 'bg-background'}`}
          >
            <LayoutGrid size={32} aria-hidden="true" className="mb-1 text-disabled" />
            <h3 className="text-base font-semibold text-text">
              {preview ? '추가된 위젯이 없습니다.' : '나만의 대시보드를 구성해 보세요'}
            </h3>
            {!preview && (
              <p className="text-sm leading-6 text-muted">
                왼쪽 분석 결과나 구성 요소를 이곳으로 드래그하여 추가해 주세요.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MissionDashboardCanvas(props) {
  return props.dashboard.design === FIXED_DASHBOARD_DESIGN ? (
    <FixedDashboardCanvas
      dashboard={props.dashboard}
      runs={props.runs}
      readOnly={props.readOnly || props.preview}
      onConfigure={props.onWidgetSettings}
      onRemove={props.onWidgetDelete}
    />
  ) : (
    <FreeformDashboardCanvas {...props} />
  );
}
