import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectAt, inspectKind, setInspectAt } from '../src/features/studio/inspectVisualModel.js';
test('visual edits change exactly one selected field and preserve IDs, logic and other personalized data', () => {
  const source = { id: 'info', layout: 'phone', setFlags: { read: true }, autoNextSceneOnClose: true, cards: [{ id: 'message', message: 'Old', variants: { interests: { sport: { message: 'Personal' } } } }, { id: 'contacts', contacts: [{ id: 'official', name: 'Office', detail: 'Old detail' }] }] };
  const changed = setInspectAt(source, ['cards', 1, 'contacts', 0, 'detail'], 'New detail');
  assert.equal(inspectAt(changed, ['cards', 1, 'contacts', 0, 'detail']), 'New detail');
  assert.equal(source.cards[1].contacts[0].detail, 'Old detail');
  assert.deepEqual(changed.cards[0], source.cards[0]);
  assert.deepEqual(changed.setFlags, source.setFlags);
  assert.equal(changed.autoNextSceneOnClose, true);
  assert.equal(changed.cards[1].contacts[0].id, 'official');
});
test('visual editor selects the same presentation family as the player, including empty supported lists', () => {
  for (const [inspect, kind] of [[{ layout: 'phone', cards: [] }, 'phone'], [{ cards: [], cashflows: [] }, 'cashflows'], [{ cards: [], planResultFrom: 'plan' }, 'plan'], [{ cards: [] }, 'cards'], [{ popupImages: [] }, 'gallery'], [{ popupImage: '' }, 'image']]) assert.equal(inspectKind(inspect), kind);
});
