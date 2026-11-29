import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectNextScene, supportsInspectAdvance } from '../src/features/studio/inspectCloseRules.js';
test('close behavior follows an explicit destination or the chapter order and rejects missing/self targets', () => {
  const scene = { id: 'A', type: 'inspect' }, scenes = [scene, { id: 'B' }, { id: 'C' }];
  assert.equal(inspectNextScene(scene, scenes, undefined)?.id, 'B');
  assert.equal(inspectNextScene(scene, scenes, 'C')?.id, 'C');
  assert.equal(inspectNextScene(scene, scenes, 'removed'), undefined);
  assert.equal(inspectNextScene(scene, scenes, 'A'), undefined);
  assert.equal(inspectNextScene(scenes[2], scenes, null), undefined);
});
test('automatic closing is offered only when the game allows this scene to continue', () => {
  assert.equal(supportsInspectAdvance({ type: 'inspect' }), true);
  assert.equal(supportsInspectAdvance({ type: 'dialogue' }), true);
  for (const type of ['choice', 'reflection', 'minigame', 'conditional', 'ending']) assert.equal(supportsInspectAdvance({ type }), false);
  assert.equal(supportsInspectAdvance({ type: 'dialogue', options: [{ id: 'a' }] }), false);
});
