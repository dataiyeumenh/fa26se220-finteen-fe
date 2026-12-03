import test from 'node:test';
import assert from 'node:assert/strict';
import { editInspectField } from '../src/features/studio/inspectEditingScope.js';
import { personalizationDisplay } from '../src/features/studio/variantOps.js';
const answers = { gender: 'MALE', age: '8_10', interest: 'SPORT' };
test('base edits propagate to inheriting groups while preserving explicit personal content', () => {
  const source = { buttonText: 'Base', variants: { 'interest:SPORT': { buttonText: 'Sport' } }, hotspot: { x: 20 }, setFlags: { read: true } };
  const next = editInspectField(source, ['buttonText'], 'Updated base');
  assert.equal(personalizationDisplay(next, {}, answers).buttonText, 'Sport');
  assert.equal(personalizationDisplay(next, {}, { interest: 'MUSIC' }).buttonText, 'Updated base');
  assert.deepEqual(next.variants, source.variants);
  assert.equal(source.buttonText, 'Base');
});
test('personal surface edits preserve base content, other groups, token definitions and routing', () => {
  const source = { buttonText: 'Base', popupImage: '{{asset}}', setFlags: { read: true }, cards: [{ id: 'message', message: 'Base message', variants: { 'interest:MUSIC': { message: 'Music message' } } }] };
  const next = editInspectField(source, ['cards', 0, 'message'], 'Sport message', answers);
  assert.equal(next.cards[0].message, 'Base message');
  assert.equal(next.cards[0].variants['interest:SPORT'].message, 'Sport message');
  assert.equal(next.cards[0].variants['interest:MUSIC'].message, 'Music message');
  assert.equal(next.popupImage, '{{asset}}');
  assert.deepEqual(next.setFlags, source.setFlags);
  assert.deepEqual(source.cards[0].variants, { 'interest:MUSIC': { message: 'Music message' } });
});
test('clearing a personal surface inherits the base and respects existing field dimensions', () => {
  const source = { message: 'Base', variants: { 'age:8_10': { message: 'Young' }, 'age:11_14': { message: 'Older' } } };
  const updated = editInspectField(source, ['message'], 'Updated young', answers);
  assert.equal(updated.variants['age:8_10'].message, 'Updated young');
  assert.equal(updated.variants['interest:SPORT'], undefined);
  const cleared = editInspectField(updated, ['message'], '', answers);
  assert.equal(personalizationDisplay(cleared, {}, answers).message, 'Base');
  assert.equal(cleared.variants['age:11_14'].message, 'Older');
});
test('hotspots, close behavior, numbers and list structure remain shared in personal mode', () => {
  const source = { hotspot: { x: 20, y: 20, width: 30, height: 25 }, variants: { 'interest:SPORT': { buttonText: 'Private' } }, shared: { items: ['Shared line'] } };
  let next = editInspectField(source, ['hotspot', 'x'], 35, answers);
  next = editInspectField(next, ['autoNextSceneOnClose'], true, answers);
  next = editInspectField(next, ['shared', 'items', 0], 'Updated shared line', answers);
  assert.equal(next.hotspot.x, 35); assert.equal(next.autoNextSceneOnClose, true);
  assert.equal(next.shared.items[0], 'Updated shared line');
  assert.deepEqual(next.variants, source.variants);
});
