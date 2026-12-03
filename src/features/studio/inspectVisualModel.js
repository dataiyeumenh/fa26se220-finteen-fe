export const inspectAt = (value, path) => path.reduce((node, key) => node?.[key], value);
export function setInspectAt(value, path, next) {
  const copy = structuredClone(value);
  let node = copy;
  for (const key of path.slice(0, -1)) node = node[key] ??= {};
  node[path.at(-1)] = next;
  return copy;
}
export function inspectKind(inspect) {
  if (inspect.layout === 'phone') return 'phone';
  if (inspect.cashflows) return 'cashflows';
  if (Object.hasOwn(inspect, 'planResultFrom')) return 'plan';
  if (inspect.cards) return 'cards';
  return inspect.popupImages ? 'gallery' : 'image';
}
