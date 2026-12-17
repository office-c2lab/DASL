import test from 'node:test';
import assert from 'node:assert/strict';
import { getTooltipPosition } from '../src/components/tooltip/tooltipStyles.js';

test('tooltips open above the trigger and flip below it near the top edge', () => {
  const viewport = { width: 800, height: 600 };
  const tooltip = { width: 200, height: 60 };
  const centered = getTooltipPosition(
    { left: 300, top: 200, bottom: 230, width: 100 },
    tooltip,
    viewport
  );
  assert.equal(centered.left, 250);
  assert.ok(centered.top + tooltip.height < 200);
  const flipped = getTooltipPosition(
    { left: 300, top: 4, bottom: 34, width: 100 },
    tooltip,
    viewport
  );
  assert.ok(flipped.top > 34);
  assert.ok(flipped.top + tooltip.height < viewport.height);
});

test('tooltips stay inside narrow viewports at both horizontal edges', () => {
  const viewport = { width: 280, height: 300 };
  const tooltip = { width: 400, height: 80 };
  for (const left of [0, 260]) {
    const position = getTooltipPosition(
      { left, top: 240, bottom: 270, width: 20 },
      tooltip,
      viewport
    );
    assert.ok(position.left >= 8);
    assert.ok(position.left + position.maxWidth <= viewport.width - 8);
    assert.ok(position.top >= 8);
    assert.ok(position.top + tooltip.height <= viewport.height - 8);
  }
});

test('sidebar and tool rail hints open beside their triggers and flip at viewport edges', () => {
  const viewport = { width: 1000, height: 600 };
  const tooltip = { width: 240, height: 60 };
  const sidebar = { left: 16, right: 60, top: 200, bottom: 244, width: 44 };
  const right = getTooltipPosition(sidebar, tooltip, viewport, 'right');
  assert.ok(right.left > sidebar.right);
  assert.equal(right.top + tooltip.height / 2, (sidebar.top + sidebar.bottom) / 2);
  const rail = { left: 940, right: 984, top: 200, bottom: 244, width: 44 };
  const left = getTooltipPosition(rail, tooltip, viewport, 'left');
  assert.ok(left.left + tooltip.width < rail.left);
  const flipped = getTooltipPosition(rail, tooltip, viewport, 'right');
  assert.ok(flipped.left + tooltip.width < rail.left);
});
