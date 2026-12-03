import { normalizeHotspot } from '../../pages/Kid/Dashboard/components/game/inspectHotspot.js';

const clamp = number => Math.min(100, Math.max(0, number));
export const hotspotPoint = (x, y, bounds) => ({ x: clamp((x - bounds.left) / bounds.width * 100), y: clamp((y - bounds.top) / bounds.height * 100) });
export function editHotspot(initial, start, end, action) {
  const dx = end.x - start.x, dy = end.y - start.y;
  if (action === 'draw') return normalizeHotspot({ x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width: Math.abs(dx), height: Math.abs(dy) });
  const region = normalizeHotspot(initial);
  if (action === 'move') return normalizeHotspot({ ...region, x: region.x + dx, y: region.y + dy });
  let left = region.x, right = region.x + region.width, top = region.y, bottom = region.y + region.height;
  if (action.includes('w')) left = Math.max(0, Math.min(right - 2, left + dx));
  if (action.includes('e')) right = Math.min(100, Math.max(left + 2, right + dx));
  if (action.includes('n')) top = Math.max(0, Math.min(bottom - 2, top + dy));
  if (action.includes('s')) bottom = Math.min(100, Math.max(top + 2, bottom + dy));
  return normalizeHotspot({ x: left, y: top, width: right - left, height: bottom - top });
}
