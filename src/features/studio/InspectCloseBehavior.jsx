import { sceneLabel } from './storyOps';
import './inspect-close-behavior.css';
import { supportsInspectAdvance, inspectNextScene } from './inspectCloseRules.js';
import { useState } from 'react';
import SceneTargetButton from './SceneTargetButton';
import { ScenePickerDialog } from './SceneDialogs';

export default function InspectCloseBehavior({ scene, scenes = [], inspect, target, onChange, onTargetChange }) {
  const [picking, setPicking] = useState(false);
  if (!supportsInspectAdvance(scene)) return <p className="inspect-close-note">Cảnh này dùng lựa chọn hoặc hoạt động để đi tiếp. Đóng cửa sổ thông tin sẽ quay lại cảnh để trẻ hoàn thành bước đó.</p>;
  const enabled = Boolean(inspect.autoNextSceneOnClose);
  const next = inspectNextScene(scene, scenes, target);
  return <section className="inspect-close-behavior" aria-label="Sau khi đóng cửa sổ thông tin">
    <h3>Sau khi trẻ đọc xong</h3>
    <label className="inspect-close-toggle"><input type="checkbox" checked={enabled} onChange={event => onChange(event.target.checked)} /><span><strong>Đóng cửa sổ này thì sang cảnh tiếp theo</strong><small>{enabled ? 'Trẻ bấm Đóng hoặc Xong rồi, câu chuyện tự đi tiếp.' : 'Đang tắt: đóng cửa sổ sẽ ở lại cảnh hiện tại.'}</small></span></label>
    {enabled && <><SceneTargetButton label="Đóng xong thì đến cảnh" ariaLabel="Đóng xong thì đến cảnh" targetId={target || next?.id} scenes={scenes} write onOpen={() => setPicking(true)} className="inspect-close-target" />
      <p className={`inspect-close-result${next ? '' : ' is-missing'}`}>{next ? `Bấm vùng / nút mở thông tin → đọc nội dung → đóng → ${sceneLabel(next)}.` : 'Chưa có cảnh đi tiếp. Hãy chọn một cảnh đích hoặc thêm cảnh mới vào chương.'}</p></>}
    <p className="inspect-close-note">Cảnh đích này cũng là nơi đi tiếp của cảnh đang soạn. Với bộ thẻ hoặc danh bạ, trẻ cần đọc đủ các mục trước khi bấm Xong rồi.</p>
    {picking && <ScenePickerDialog title="Đóng xong thì đến cảnh nào?" scenes={scenes} currentId={next?.id} excludeId={scene.id} onPick={id => { onTargetChange(id); setPicking(false); }} onPickFollowing={() => { onTargetChange(null); setPicking(false); }} onClose={() => setPicking(false)} />}
  </section>;
}
