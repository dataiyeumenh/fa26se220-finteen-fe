import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import ContentForm from './ContentForm';
import { normalizeEndings, normalizeInspect } from './authoringModel';
import './content-authoring.css';
import HotspotDesigner from './HotspotDesigner';
import { normalizeHotspot } from '../../pages/Kid/Dashboard/components/game/inspectHotspot';
import { personalizationDisplay } from './variantOps';
import InspectVisualEditor from './InspectVisualEditor';
import { inspectNextScene, supportsInspectAdvance } from './inspectCloseRules.js';

export default function ContentDialog({ title, value, defaults, scenes, stats, onSave, onClose, onPickImage, description, background, tokens, sceneType, scene, answers, scopeLabel }) {
  const [draft, setDraft] = useState(() => structuredClone(value));
  const [error, setError] = useState('');
  const [target, setTarget] = useState(scene?.nextSceneId);
  const [targetChanged, setTargetChanged] = useState(false);
  const inspectMode = defaults && 'buttonText' in defaults && 'popupImages' in defaults;
  const save = () => {
    if (inspectMode && draft.autoNextSceneOnClose && supportsInspectAdvance(scene) && !inspectNextScene(scene, scenes, target)) return setError('Hãy chọn cảnh sẽ mở sau khi đóng cửa sổ thông tin.');
    if (draft.layout === 'phone' && !draft.cards?.length) return setError('Màn điện thoại cần ít nhất một thẻ. Thêm thẻ thông tin trước khi áp dụng.');
    if (inspectMode && Array.isArray(draft.cards) && !draft.cards.length && !draft.cashflows?.length && !Object.hasOwn(draft, 'planResultFrom')) return setError('Hãy thêm ít nhất một thẻ, hoặc chọn kiểu nội dung khác.');
    if (inspectMode && Object.hasOwn(draft, 'planResultFrom') && !draft.planResultFrom) return setError('Chọn màn lập kế hoạch để lấy kết quả.');
    const content = inspectMode ? normalizeInspect(draft) : draft;
    const next = content.hotspot ? { ...content, hotspot: normalizeHotspot(content.hotspot) } : content;
    onSave(normalizeEndings(next), inspectMode && targetChanged ? { nextSceneId: target } : undefined);
  };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent layout="studio-content" className={`content-authoring-dialog ${inspectMode ? 'inspect-authoring-dialog' : 'studio-dialog'}`} aria-describedby={undefined}>
      <header><DialogTitle className="studio-dialog-title">{inspectMode ? 'Soạn nội dung như trong game' : title}</DialogTitle><p className="studio-muted">{inspectMode ? 'Bấm vào phần muốn sửa trên màn hình game. Nội dung thay đổi sẽ hiện ngay tại chỗ.' : description || 'Mở từng nhóm để chỉnh. Thêm mục để tạo nội dung mới; dùng mũi tên để sắp xếp.'}</p></header>
      <div className="content-authoring-body">{inspectMode ? <InspectVisualEditor value={draft} onChange={setDraft} defaults={defaults} sample={value} scenes={scenes} stats={stats} onPickImage={onPickImage} tokens={tokens} background={background} sceneType={sceneType} answers={answers} scopeLabel={scopeLabel} scene={scene} target={target} onTargetChange={id => { setTarget(id); setTargetChanged(true); setError(''); }} /> : <>{draft.hotspot && <HotspotDesigner value={draft.hotspot} background={background} onChange={hotspot => setDraft(old => ({ ...old, hotspot }))} />}<ContentForm value={draft} onChange={setDraft} defaults={defaults} sample={value} displayValue={personalizationDisplay(draft, tokens)} scenes={scenes} stats={stats} onPickImage={onPickImage} /></>}</div>
      <footer>{error && <p className="studio-error" role="alert">{error}</p>}<div className="studio-dialog-actions"><span className="studio-muted">Áp dụng vào bản soạn, rồi Lưu nháp để lưu chương.</span><button type="button" onClick={onClose}>Hủy</button><button type="button" className="is-primary" onClick={save}>Áp dụng</button></div></footer>
    </DialogContent>
  </Dialog>;
}
