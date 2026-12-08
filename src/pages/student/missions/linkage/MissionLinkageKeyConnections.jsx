import { linkageConnectionLabels } from './missionLinkageKeyPreview';

const lineClass = state =>
  state === 'complete'
    ? 'border-primary'
    : state === 'invalid'
      ? 'border-deep-blue border-dashed'
      : 'border-disabled border-dashed';
const dotClass = state =>
  state === 'complete' ? 'bg-primary' : state === 'invalid' ? 'bg-deep-blue' : 'bg-disabled';

export default function MissionLinkageKeyConnections({
  connections,
  state,
  completeLabel = '값 일치',
}) {
  return (
    <div
      role="img"
      aria-label={`연결선 상태: ${connections.map((item, index) => `${String.fromCharCode(66 + index)} ${linkageConnectionLabels[item.state]}`).join(', ')}`}
      data-connection-state={state}
      className="relative grid gap-3"
      style={{ gridTemplateRows: `repeat(${connections.length}, minmax(0, 1fr))` }}
    >
      <div
        aria-hidden="true"
        className={`absolute top-1/2 left-0 w-1/2 border-t ${lineClass(state)}`}
      />
      <div
        aria-hidden="true"
        className={`absolute top-1/2 left-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${dotClass(state)}`}
      />
      {connections.map((item, index) => (
        <div
          key={item.id}
          data-connection-state={item.state}
          className="relative"
          aria-hidden="true"
        >
          {connections.length > 1 && (
            <div
              className={`absolute left-1/2 border-l ${index === 0 ? 'top-1/2' : '-top-1.5'} ${index === connections.length - 1 ? 'bottom-1/2' : '-bottom-1.5'} ${lineClass(item.state)}`}
            />
          )}
          <div className={`absolute top-1/2 right-0 w-1/2 border-t ${lineClass(item.state)}`} />
          <div
            className={`absolute top-1/2 right-0 size-1.5 translate-x-1/2 -translate-y-1/2 rounded-full ${dotClass(item.state)}`}
          />
        </div>
      ))}
      {state !== 'pending' && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded bg-surface px-1 py-0.5 text-center text-[10px] whitespace-nowrap text-muted"
        >
          {state === 'complete' ? completeLabel : linkageConnectionLabels[state]}
        </span>
      )}
    </div>
  );
}
