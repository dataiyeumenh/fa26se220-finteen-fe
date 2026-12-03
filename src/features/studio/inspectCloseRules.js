export const supportsInspectAdvance = scene => Boolean(scene) && !scene.options?.length && ['inspect', 'scene', 'dialogue', 'summary', 'cutscene'].includes(scene.type);
export function inspectNextScene(scene, scenes, target) {
  if (target) return scenes.find(item => item.id === target && item.id !== scene.id);
  const index = scenes.findIndex(item => item.id === scene.id);
  return index >= 0 ? scenes[index + 1] : undefined;
}
