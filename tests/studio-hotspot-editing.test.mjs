import test from 'node:test';
import assert from 'node:assert/strict';
import { editHotspot, hotspotPoint } from '../src/features/studio/hotspotEditing.js';
import { legacyInspectRegion } from '../src/pages/Kid/Dashboard/components/game/inspectHotspot.js';
test('legacy regions match the visible fixed-size player button without creating saved coordinates', () => {
  const region = legacyInspectRegion(1440, 1000, 2);
  assert.equal(region.width, 15.625);
  assert.ok(Math.abs(region.x - 41.6875) < .001);
  assert.ok(Math.abs(region.y - 49.1666666667) < .001);
  assert.deepEqual(legacyInspectRegion(100, 50, 2), { x: 0, y: 0, width: 100, height: 100 });
  assert.equal(legacyInspectRegion(0, 100, 2), null);
});
test('drawing works in either direction in image coordinates, independently of image aspect ratio', () => {
  assert.deepEqual(hotspotPoint(300, 150, { left: 100, top: 50, width: 1000, height: 400 }), { x: 20, y: 25 });
  assert.deepEqual(editHotspot(null, { x: 60, y: 70 }, { x: 20, y: 25 }, 'draw'), { x: 20, y: 25, width: 40, height: 45 });
  assert.deepEqual(hotspotPoint(-20, 600, { left: 0, top: 0, width: 1000, height: 400 }), { x: 0, y: 100 });
});
test('moving keeps the complete rectangle inside the image without shrinking it', () => {
  assert.deepEqual(editHotspot({ x: 20, y: 25, width: 40, height: 45 }, { x: 0, y: 0 }, { x: 100, y: -100 }, 'move'), { x: 60, y: 0, width: 40, height: 45 });
});
test('corner and edge resizing keep the opposite edge anchored and enforce the minimum size', () => {
  const original = { x: 20, y: 25, width: 40, height: 45 };
  assert.deepEqual(editHotspot(original, { x: 20, y: 25 }, { x: 10, y: 10 }, 'nw'), { x: 10, y: 10, width: 50, height: 60 });
  assert.deepEqual(editHotspot(original, { x: 20, y: 25 }, { x: 90, y: 25 }, 'w'), { x: 58, y: 25, width: 2, height: 45 });
  assert.deepEqual(editHotspot(original, { x: 60, y: 70 }, { x: 100, y: 100 }, 'se'), { x: 20, y: 25, width: 80, height: 75 });
  assert.deepEqual(original, { x: 20, y: 25, width: 40, height: 45 });
});
