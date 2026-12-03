// Legacy scenes have a fixed-size button centered on the stage. Share the
// geometry with the editor so opening an old scene shows its actual hit area.
export const LEGACY_INSPECT_STYLE = { left: '49.5%', top: '60%', width: 225, height: 156, transform: 'translate(-50%, -50%)' };

export function legacyInspectRegion(viewportWidth, viewportHeight, imageRatio) {
  if (!(viewportWidth > 0 && viewportHeight > 0 && imageRatio > 0)) return null;
  const width = Math.min(viewportWidth, viewportHeight * imageRatio), height = width / imageRatio;
  const centerX = width * parseFloat(LEGACY_INSPECT_STYLE.left) / 100, centerY = height * parseFloat(LEGACY_INSPECT_STYLE.top) / 100;
  const left = Math.max(0, centerX - LEGACY_INSPECT_STYLE.width / 2);
  const right = Math.min(width, centerX + LEGACY_INSPECT_STYLE.width / 2);
  const top = Math.max(0, centerY - LEGACY_INSPECT_STYLE.height / 2);
  const bottom = Math.min(height, centerY + LEGACY_INSPECT_STYLE.height / 2);
  return { x: left / width * 100, y: top / height * 100, width: (right - left) / width * 100, height: (bottom - top) / height * 100 };
}

export function normalizeHotspot(value = {}) {
  const number = (key, fallback) =>
    Number.isFinite(Number(value[key])) ? Number(value[key]) : fallback;
  const width = Math.max(2, Math.min(100, number("width", 30)));
  const height = Math.max(2, Math.min(100, number("height", 20)));
  return {
    x: Math.max(0, Math.min(100 - width, number("x", 0))),
    y: Math.max(0, Math.min(100 - height, number("y", 0))),
    width,
    height,
  };
}
