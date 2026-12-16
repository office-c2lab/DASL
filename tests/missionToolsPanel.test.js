import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useMissionToolsStore } from '../src/stores/useMissionToolsStore.js';

const state = () => useMissionToolsStore.getState();
beforeEach(() => useMissionToolsStore.setState({ pageKey: null, active: null }));

test('each page entry opens its stage tool, including re-entry after closing or using AI', () => {
  state().enterPage('profiling:visit1');
  assert.equal(state().active, 'stage');
  state().setActive('profiling:visit1', 'ai');
  assert.equal(state().active, 'ai');
  state().enterPage('governance:visit2');
  assert.equal(state().active, 'stage');
  state().setActive('governance:visit2', null);
  assert.equal(state().active, null);
  state().enterPage('governance:visit2');
  assert.equal(state().active, 'stage');
  state().leavePage('governance:visit2');
  assert.equal(state().active, null);
  state().enterPage('profiling:visit3');
  assert.equal(state().active, 'stage');
});

test('late updates and unmount cleanup from the previous page cannot close the current panel', () => {
  state().enterPage('analysis');
  state().enterPage('visualization');
  state().setActive('analysis', null);
  state().leavePage('analysis');
  assert.equal(state().pageKey, 'visualization');
  assert.equal(state().active, 'stage');
});

test('review cleanup preserves another selected tool and invalid tool names are ignored', () => {
  state().enterPage('submission');
  state().setActive('submission', 'ai');
  state().setActive('submission', current => (current === 'stage' ? null : current));
  assert.equal(state().active, 'ai');
  state().setActive('submission', 'invalid');
  assert.equal(state().active, 'ai');
  state().setActive('submission', 'stage');
  state().setActive('submission', current => (current === 'stage' ? null : current));
  assert.equal(state().active, null);
});
