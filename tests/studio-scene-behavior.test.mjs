import test from 'node:test';
import assert from 'node:assert/strict';
import { behaviorSections, behaviorValue } from '../src/features/studio/sceneBehavior.js';

const keys = (scene, chapter) => behaviorSections(scene, chapter).map(item => item.key);
test('scene behavior presents only settings used by that scene and chapter', () => {
  const regular = keys({ type: 'dialogue' }, { id: 'CH03' });
  assert.deepEqual(regular, ['setFlags', 'effects', 'requiredInspections', 'knowledgeUnits']);
  const choice = keys({ type: 'choice' });
  assert.ok(choice.includes('reviewAction'));
  assert.ok(!choice.includes('setFlags') && !choice.includes('effects') && !choice.includes('requiredInspections'));
  const reflection = keys({ type: 'activity' });
  assert.ok(reflection.includes('activity') && reflection.includes('completionOption'));
  assert.ok(!reflection.includes('effects'));
  assert.ok(keys({ type: 'dialogue' }, { id: 'CH08' }).includes('marketSettlement'));
  assert.ok(!keys({ type: 'dialogue' }, { id: 'CH05' }).includes('marketSettlement'));
  assert.ok(!keys({ type: 'conditional' }).includes('effects'));
});
test('existing settings remain accessible even outside their usual scene type', () => {
  const original = { type: 'choice', effects: { SAVING: 5 }, planSummary: { cases: [{ text: 'Existing' }] }, rubric: { score: 3 } };
  const snapshot = structuredClone(original);
  assert.ok(['effects', 'planSummary', 'rubric'].every(key => keys(original).includes(key)));
  assert.deepEqual(original, snapshot);
});
test('enabling a setting does not invent actions or change starting scores', () => {
  assert.deepEqual(behaviorValue('effects'), {});
  assert.deepEqual(behaviorValue('setFlags'), {});
  const first = behaviorValue('completionOption');
  first.setFlags.new = true;
  assert.deepEqual(behaviorValue('completionOption').setFlags, {});
});
