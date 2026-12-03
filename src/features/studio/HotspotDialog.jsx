import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import { sceneLabel } from './storyOps';
import HotspotDesigner from './HotspotDesigner';
import InspectCloseBehavior from './InspectCloseBehavior.jsx';
import { inspectNextScene } from './inspectCloseRules.js';
import './content-authoring.css';

export default function HotspotDialog({ scene, scenes, onSave, onClose, scopeLabel, buttonText }) {
  const [draft, setDraft] = useState(() => scene.inspect?.hotspot ? structuredClone(scene.inspect.hotspot) : undefined);
  const [inspect, setInspect] = useState(() => ({ ...scene.inspect }));
  const [target, setTarget] = useState(scene.nextSceneId);
  const [error, setError] = useState('');
  const save = () => {
    if (inspect.autoNextSceneOnClose && !inspectNextScene(scene, scenes, target)) return setError('Hãy chọn cảnh sẽ mở sau khi đóng cửa sổ thông tin.');
    onSave(draft, inspect, target);
  };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent layout="studio-content" className="studio-dialog content-authoring-dialog hotspot-authoring-dialog" aria-describedby="hotspot-dialog-description">
    <header><DialogTitle className="studio-dialog-title">Chọn vùng bấm trên ảnh nền</DialogTitle><p id="hotspot-dialog-description" className="studio-muted">{sceneLabel(scene)} · Kéo để khoanh đúng đồ vật trẻ cần bấm.</p></header>
    <div className="content-authoring-body">{scopeLabel && <p className="inspect-scope-note"><strong>Ảnh đang xem: {scopeLabel}.</strong> Vùng bấm, cảnh đích và cách đi tiếp dùng chung cho mọi bé. Thay đổi ở đây cũng cập nhật bản gốc.</p>}<HotspotDesigner value={draft} background={scene.background} onChange={setDraft} legacyFallback={['inspect', 'scene', 'cutscene'].includes(scene.type)} /><p className="hotspot-dialog-result">{draft ? <>Khi trẻ bấm trong khung, game sẽ mở “{buttonText || scene.inspect?.buttonText || 'Xem thông tin'}”.</> : 'Chưa có vùng riêng: game sẽ dùng nút mở thông tin mặc định.'}</p><InspectCloseBehavior scene={scene} scenes={scenes} inspect={inspect} target={target} onChange={enabled => { setInspect(old => ({ ...old, autoNextSceneOnClose: enabled })); setError(''); }} onTargetChange={id => { setTarget(id); setError(''); }} /></div>
    <footer>{error && <p className="studio-error" role="alert">{error}</p>}<div className="studio-dialog-actions"><span className="studio-muted">Áp dụng vào bản soạn, rồi Lưu nháp. Dùng Chơi thử từ cảnh này để kiểm tra.</span><button type="button" onClick={onClose}>Hủy</button><button type="button" className="is-primary" onClick={save}>Áp dụng vùng bấm</button></div></footer>
  </DialogContent></Dialog>;
}
