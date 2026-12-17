export const tooltipSurfaceClass =
  'rounded-lg border border-border bg-navy px-3 py-2 text-xs leading-5 font-normal whitespace-pre-wrap break-words text-surface shadow-lg shadow-navy/10';

export const chartTooltipProps = {
  contentStyle: {
    background: 'var(--color-navy)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 12,
    lineHeight: '20px',
    color: 'var(--color-surface)',
    boxShadow: '0 10px 15px -3px color-mix(in srgb, var(--color-navy) 10%, transparent)',
  },
  labelStyle: { color: 'var(--color-surface)', margin: 0 },
  itemStyle: { color: 'var(--color-surface)', padding: 0 },
};

export function getTooltipPosition(anchor, tooltip, viewport, placement = 'top') {
  const gap = 8;
  const maxWidth = Math.max(0, Math.min(320, viewport.width - gap * 2));
  const width = Math.min(tooltip.width, maxWidth);
  const above = anchor.top - tooltip.height - gap;
  const below = anchor.bottom + gap;
  let top = above >= gap ? above : Math.min(below, viewport.height - tooltip.height - gap);
  let left = anchor.left + (anchor.width - width) / 2;
  if (placement === 'right' || placement === 'left') {
    const right = anchor.right ?? anchor.left + anchor.width;
    const preferred = placement === 'right' ? right + gap : anchor.left - width - gap;
    const alternative = placement === 'right' ? anchor.left - width - gap : right + gap;
    if (preferred >= gap && preferred + width <= viewport.width - gap) {
      left = preferred;
      top = anchor.top + (anchor.bottom - anchor.top - tooltip.height) / 2;
    } else if (alternative >= gap && alternative + width <= viewport.width - gap) {
      left = alternative;
      top = anchor.top + (anchor.bottom - anchor.top - tooltip.height) / 2;
    }
  } else if (placement === 'bottom' && below + tooltip.height <= viewport.height - gap) {
    top = below;
  }
  return {
    left: Math.max(gap, Math.min(left, viewport.width - width - gap)),
    top: Math.max(gap, Math.min(top, viewport.height - tooltip.height - gap)),
    maxWidth,
  };
}
