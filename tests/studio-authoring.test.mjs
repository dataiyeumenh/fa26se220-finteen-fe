import test from 'node:test';
import assert from 'node:assert/strict';
import { remapOwnedIds, defaultListItem, normalizeEndings, conditionForEditing, createInspectPreset, normalizeInspect } from '../src/features/studio/authoringModel.js';
import { optionLockReason } from '../src/pages/Kid/Dashboard/components/game/conditions.js';
import { settingFields } from '../src/features/studio/minigameOps.js';
import { conditionActions, duplicateLinked } from '../src/features/studio/storyOps.js';
import { createGame, replaceGamePreset, GAME_LABELS, gamePresets, synchronizeAnswers } from '../src/features/studio/gameAuthoring.js';

test('duplicating a choice remaps local inspect locks, required inspections and option references', () => {
  const source = { id: 'q', type: 'choice', choiceGroup: 'decisions', title: 'Question', inspect: { id: 'info', setFlags: { read_shared: true } }, requiredInspections: ['info'], options: [{ id: 'a', text: 'A', condition: { all: [{ var: 'inspected:info', op: '==', value: true }, { var: 'choice:decisions', op: '==', value: 'a' }] }, nextSceneId: 'end' }] };
  const before = structuredClone(source);
  const copy = duplicateLinked([source, { id: 'end', type: 'ending' }], 0, 'copy').scenes[0];
  assert.equal(copy.inspect.id, 'copy_INS');
  assert.deepEqual(copy.requiredInspections, ['copy_INS']);
  assert.equal(copy.options[0].condition.all[0].var, 'inspected:copy_INS');
  assert.equal(copy.options[0].condition.all[1].var, 'choice:copy');
  assert.equal(copy.options[0].condition.all[1].value, 'copy_OPT1');
  assert.deepEqual(copy.inspect.setFlags, { read_shared: true });
  assert.deepEqual(source, before);
});

test('duplicated list items get unique owned IDs without rewriting external destinations or visible text', () => {
  const source = { id: 'card', label: 'card', options: [{ id: 'a', nextSceneId: 'external' }], grade: { rule: { eq: 'a' } } };
  const a = remapOwnedIds(source), b = remapOwnedIds(source);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.options[0].id, b.options[0].id);
  assert.equal(a.grade.rule.eq, a.options[0].id);
  assert.equal(a.label, 'card');
  assert.equal(a.options[0].nextSceneId, 'external');
  const blank = defaultListItem('popupImages', []);
  assert.deepEqual(blank, { src: '', caption: 'Ảnh mới', description: '' });
});

test('all supported game kinds have complete independent presets for a chapter without a sample', () => {
  for (const kind of Object.keys(GAME_LABELS)) {
    const game = createGame(kind, 'new-game');
    assert.equal(game.id, 'new-game');
    assert.equal(game.kind, kind);
    assert.ok(game.config || game.items || game.questions || game.zones || game.rounds || game.draggables || game.expenses);
    assert.deepEqual(game.onComplete.setFlags, {});
    if (kind === 'NEED_WANT') assert.equal(settingFields(game).images.length, game.items.length);
    const next = createGame(kind, 'other-game');
    game.title = 'Changed';
    assert.notEqual(next.title, 'Changed');
  }
  assert.equal(gamePresets('FUTURE_PLAN').length, 3);
  assert.equal(createGame('FUTURE_PLAN', 'g', gamePresets('FUTURE_PLAN')[2].key).config.mode, 'planner');
  assert.throws(() => createGame('UNSUPPORTED', 'g'));
});

test('changing either legacy answers or simple scoring keeps both scoring paths aligned after reorder', () => {
  const previous = { items: [{ id: 'a', category: 'NEEDS', grade: { rule: { eq: 'NEEDS' } } }, { id: 'b', category: 'WANTS', grade: { rule: { eq: 'WANTS' } } }] };
  const next = structuredClone(previous);
  next.items.reverse();
  next.items[0].category = 'NEEDS';
  next.items[1].grade.rule.eq = 'WANTS';
  const result = synchronizeAnswers(next, previous);
  assert.equal(result.items[0].grade.rule.eq, 'NEEDS');
  assert.equal(result.items[1].category, 'WANTS');
  assert.equal(previous.items[0].category, 'NEEDS');
});

test('ending priorities include new endings, remove deleted IDs and preserve explicit existing priority', () => {
  const source = { endingRules: { priorityOrder: ['removed', 'b'], endings: [{ id: 'a' }, { id: 'b' }] }, metadata: { retained: true } };
  const result = normalizeEndings(source);
  assert.deepEqual(result.endingRules.priorityOrder, ['b', 'a']);
  assert.deepEqual(source.endingRules.priorityOrder, ['removed', 'b']);
  assert.deepEqual(result.metadata, { retained: true });
});

test('legacy requirements become editable conditions with the same unlocking behavior', () => {
  const source = { condition: { type: 'ALWAYS_UNLOCKED' }, requires: { minMoney: 100, flags: ['read'], inspected: ['info'], lockedReason: 'Read first' } };
  const condition = conditionForEditing(source.condition, source.requires);
  for (const ctx of [{ money: 0 }, { money: 100, flags: { read: true } }, { money: 100, flags: { read: true }, inspectedIds: { info: true } }]) {
    assert.equal(Boolean(optionLockReason(source, ctx)), Boolean(optionLockReason({ condition, lockedReason: 'Read first' }, ctx)));
  }
  assert.deepEqual(conditionForEditing({ type: 'ALWAYS_UNLOCKED' }), { all: [] });
  assert.deepEqual(conditionForEditing({ field: 'SAVING', operator: '>=', value: 20 }), { var: 'SAVING', op: '>=', value: 20 });
});

test('inspect presets create the dependent fields needed by cashflow and phone renderers', () => {
  const source = { id: 'info', buttonText: 'Open', setFlags: { read: true }, popupImage: 'old.webp' };
  const cash = createInspectPreset(source, 'cashflows');
  assert.deepEqual(cash.cards, []);
  assert.equal(cash.cashflows.length, 1);
  const phone = createInspectPreset(source, 'phone');
  assert.equal(phone.layout, 'phone');
  assert.equal(phone.cards.length, 2);
  assert.ok(phone.cards[1].contacts.length);
  assert.deepEqual(phone.setFlags, source.setFlags);
  assert.equal(source.popupImage, 'old.webp');
  assert.deepEqual(normalizeInspect({ cashflows: [{ income: 100 }] }).cards, []);
});

test('planner feasibility is available as a computed action without treating numeric projections as booleans', () => {
  const scenes = [{ id: 'plan', game: { title: 'Monthly plan', config: { mode: 'planner', planner: { projectionFlags: { feasible: 'plan_ok', yearSavings: 'annual_total' } } } } }];
  const actions = conditionActions(scenes);
  assert.equal(actions.find(action => action.var === 'flag:plan_ok')?.resettable, true);
  assert.equal(actions.some(action => action.var === 'flag:annual_total'), false);
  assert.match(actions[0].location, /1/);
  assert.equal(conditionActions([{ id: 'missing', game: { config: { mode: 'planner', planner: {} } } }]).length, 0);
});

test('switching game presets retains the scene completion actions and the game ID', () => {
  const source = { ...createGame('FUTURE_PLAN', 'game-kept'), onComplete: { setFlags: { done: true }, deltaStats: { SAVING: 5 } } };
  const changed = replaceGamePreset(source, gamePresets('FUTURE_PLAN')[2].key);
  assert.equal(changed.id, 'game-kept');
  assert.equal(changed.config.mode, 'planner');
  assert.deepEqual(changed.onComplete, source.onComplete);
  changed.onComplete.setFlags.done = false;
  assert.equal(source.onComplete.setFlags.done, true);
});
