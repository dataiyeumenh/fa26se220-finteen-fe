import { textGroups, settingFields, getAt, setAt } from './minigameOps.js';
import { CATALOG, dimOf, setVariantField, STRUCTURAL } from './variantOps.js';

export function visualFields(game) {
  const fields = textGroups(game).flatMap(group => group.fields.map(field => ({ ...field, section: group.label, type: 'text' })));
  fields.push(...settingFields(game).images.map(field => ({ ...field, section: 'Ảnh trên màn chơi', type: 'image' })));
  return fields.filter(field => !STRUCTURAL.has(String(field.path.at(-1))) && !field.path.some(key => ['grade', 'onComplete', 'variants'].includes(key)))
    .map(field => ({ ...field, key: JSON.stringify(field.path) }));
}

const normalize = value => String(value || '').replace(/\s+/g, ' ').trim();
export function matchVisualFields(fields, value, image = false) {
  return fields.filter(field => field.type === (image ? 'image' : 'text') && normalize(field.value) === normalize(value));
}

export function editVisualField(game, path, value, answers) {
  const next = structuredClone(game);
  let parent = next;
  for (const key of path.slice(0, -1)) {
    if (!parent[key]) parent[key] = {};
    parent = parent[key];
  }
  const ownerPath = path.slice(0, -1), field = path.at(-1), owner = getAt(next, ownerPath);
  if (answers && !Array.isArray(owner)) {
    const existing = Object.entries(owner.variants || {}).find(([, variant]) => Object.hasOwn(variant, field));
    const dimension = existing ? dimOf(existing[0]) : 'interest';
    if (CATALOG[dimension]?.includes(answers[dimension])) {
      const changed = setVariantField(owner, `${dimension}:${answers[dimension]}`, field, value);
      if (ownerPath.length) setAt(next, ownerPath, changed);
      else return changed;
      return next;
    }
  }
  setAt(next, path, value);
  return next;
}
