import test from 'node:test';
import assert from 'node:assert/strict';
import { visualFields, matchVisualFields, editVisualField } from '../src/features/studio/minigameVisualModel.js';
import { personalizationDisplay } from '../src/features/studio/variantOps.js';

test('indexes visible content including choices while excluding IDs and grading', () => {
  const game = { title: 'Cần hay Muốn?', options: [{ id: 'ONE', label: 'Bữa ăn hàng ngày' }], grade: { rule: { eq: 'Đáp án bí mật' } }, onComplete: { message: 'Không phải chữ trên màn chơi' } };
  const fields = visualFields(game);
  assert.ok(fields.some(field => field.path.join('.') === 'options.0.label'));
  assert.ok(fields.every(field => !field.path.includes('grade') && !field.path.includes('onComplete') && !field.path.includes('id')));
});
test('duplicate text requires disambiguation rather than changing an arbitrary field', () => {
  const fields = visualFields({ title: 'Cùng nội dung', items: [{ label: 'Cùng nội dung' }] });
  assert.equal(matchVisualFields(fields, '  Cùng   nội dung ').length, 2);
  assert.equal(matchVisualFields(fields, 'Nội dung tự tính').length, 0);
});
test('personal edits preserve base, other groups and grading', () => {
  const game = { title: 'Tiêu đề gốc', items: [{ label: 'Nội dung gốc', grade: { rule: { eq: 'A' } }, variants: { 'interest:MUSIC': { label: 'Âm nhạc' } } }] };
  const edited = editVisualField(game, ['items', 0, 'label'], 'Thể thao', { interest: 'SPORT' });
  assert.equal(edited.items[0].label, 'Nội dung gốc');
  assert.equal(edited.items[0].variants['interest:MUSIC'].label, 'Âm nhạc');
  assert.equal(personalizationDisplay(edited, {}, { interest: 'SPORT' }).items[0].label, 'Thể thao');
  assert.deepEqual(edited.items[0].grade, game.items[0].grade);
  assert.equal(game.items[0].variants['interest:SPORT'], undefined);
  assert.equal(editVisualField(game, ['title'], 'Gốc mới').title, 'Gốc mới');
});
test('edits default headings even when the original JSON omits texts', () => {
  const game = { title: 'Tên trong trình soạn' };
  const base = editVisualField(game, ['texts', 'heading'], 'Chữ trên màn chơi');
  assert.equal(base.texts.heading, 'Chữ trên màn chơi');
  assert.equal(base.title, game.title);
  const personal = editVisualField(game, ['texts', 'heading'], 'Theo thể thao', { interest: 'SPORT' });
  assert.equal(personal.texts.heading, undefined);
  assert.equal(personal.texts.variants['interest:SPORT'].heading, 'Theo thể thao');
});
