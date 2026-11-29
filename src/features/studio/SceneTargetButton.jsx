import { SceneThumb } from './SceneDialogs';
import { sceneLabel } from './storyOps';

export default function SceneTargetButton({ label, targetId, scenes, write, onOpen, className = '', ariaLabel }) {
  const index = scenes.findIndex(scene => scene.id === targetId);
  const target = scenes[index];
  return <div className={`scene-target ${className}`}>
    <span>{label}</span>
    <button type="button" disabled={!write} onClick={onOpen} aria-label={ariaLabel} className={!target ? 'is-missing' : ''}>
      {target ? <><SceneThumb scene={target} /><span><b>Cảnh {index + 1}</b> {sceneLabel(target)}</span></> : <span>{targetId ? 'Cảnh không còn, chọn lại' : 'Chưa chọn'}</span>}
    </button>
  </div>;
}
