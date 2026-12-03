import { useState } from 'react';
import { ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '../../components/ui/dialog';
import { authoringKey, fieldLabel, SCENE_DEFAULTS } from './authoringModel';
import { behaviorSections, behaviorValue, readableKey } from './sceneBehavior';
import { conditionActions, sceneLabel, TYPE_LABEL, typeOf } from './storyOps';
import { personalizationDisplay } from './variantOps';
import ContentForm from './ContentForm';
import './content-authoring.css';
import './scene-behavior.css';

function MemoryEditor({ value, onChange, scenes, labels, onLabel }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const known = [...new Set(scenes.flatMap(scene => [
    ...Object.keys(scene.setFlags || {}), ...Object.keys(scene.inspect?.setFlags || {}),
    ...(scene.options || []).flatMap(option => [option.flag, ...Object.keys(option.setFlags || {})]),
    ...Object.keys(scene.game?.onComplete?.setFlags || {}), ...Object.keys(scene.completionOption?.setFlags || {}),
  ]).filter(Boolean))];
  const add = () => {
    const key = authoringKey(name);
    if (!/^[A-Za-z][A-Za-z0-9_:-]*$/.test(key)) return setError('Hãy nhập tên bắt đầu bằng chữ, ví dụ “Đã tìm hiểu công việc”.');
    if (Object.hasOwn(value, key)) return setError('Việc này đã có trong danh sách.');
    onLabel(key, name.trim()); onChange({ ...value, [key]: true }); setName(''); setError('');
  };
  return <div className="behavior-fields">
    {Object.entries(value).map(([key, done]) => <div key={key} className="behavior-memory-row">
      <div><strong>{labels[key] || readableKey(key)}</strong><details className="behavior-code"><summary>Mã dùng để nối với điều kiện</summary><code>{key}</code></details></div>
      {typeof done === 'boolean' ? <label>Ghi nhớ là<select aria-label={`Trạng thái ${key}`} value={String(done)} onChange={event => onChange({ ...value, [key]: event.target.value === 'true' })}><option value="true">Đã làm</option><option value="false">Chưa làm</option></select></label> : <ContentForm name={key} label="Giá trị đã có" value={done} onChange={next => onChange({ ...value, [key]: next })} />}
      <button type="button" aria-label={`Bỏ ghi nhớ ${key}`} onClick={() => { const next = { ...value }; delete next[key]; onChange(next); }}><Trash2 size={16} /></button>
    </div>)}
    {!Object.keys(value).length && <p className="behavior-empty">Chưa ghi nhớ việc nào.</p>}
    <div className="behavior-add"><label>Tên việc cần ghi nhớ<input aria-label="Tên việc cần ghi nhớ" list="scene-memory-choices" placeholder="Ví dụ: Đã tìm hiểu công việc" value={name} onChange={event => { setName(event.target.value); setError(''); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} /></label><button type="button" disabled={!name.trim()} onClick={add}><Plus size={16} />Thêm việc</button></div>
    <datalist id="scene-memory-choices">{known.filter(key => !Object.hasOwn(value, key)).map(key => <option key={key} value={key}>{labels[key] || readableKey(key)}</option>)}</datalist>
    <p className="behavior-help">Để dùng lại một việc đã có, chọn từ gợi ý. Tên mới được tạo mã tự động; bạn không cần tự viết mã.</p>
    {error && <p className="studio-error" role="alert">{error}</p>}
  </div>;
}

function InspectionEditor({ value, onChange, scenes, currentId }) {
  const options = scenes.filter(scene => scene.inspect?.id).sort((a, b) => Number(b.id === currentId) - Number(a.id === currentId));
  const ids = options.map(scene => scene.inspect.id);
  return <div className="behavior-fields">
    {!options.length && <p className="behavior-empty">Chương chưa có nội dung mở khi bấm. Đóng cửa sổ này và dùng “Thêm nội dung mở khi bấm” tại cảnh chứa dữ kiện trước.</p>}
    {options.map(scene => <label className="behavior-check" key={scene.inspect.id}><input type="checkbox" checked={value.includes(scene.inspect.id)} onChange={event => onChange(event.target.checked ? [...value, scene.inspect.id] : value.filter(id => id !== scene.inspect.id))} /><span><strong>{scene.inspect.buttonText || 'Mở thông tin'}</strong><small>{sceneLabel(scene)}{scene.id === currentId ? ' · Ngay trong cảnh này' : ' · Cần được mở ở cảnh trước'}</small></span></label>)}
    {value.filter(id => !ids.includes(id)).map(id => <div key={id} className="behavior-warning">Không tìm thấy nội dung đã chọn: <code>{id}</code><button type="button" onClick={() => onChange(value.filter(old => old !== id))}>Bỏ yêu cầu này</button></div>)}
  </div>;
}

function SceneTarget({ value, onChange, scenes, currentId, label = 'Cảnh sẽ mở' }) {
  return <label className="content-form-field">{label}<select aria-label={label} value={value || ''} onChange={event => onChange(event.target.value || null)}><option value="">Chọn cảnh</option>{value && !scenes.some(scene => scene.id === value) && <option value={value}>Cảnh chưa tìm thấy: {value}</option>}{scenes.filter(scene => scene.id !== currentId).map(scene => <option key={scene.id} value={scene.id}>{sceneLabel(scene)}</option>)}</select></label>;
}

function StatEditor({ value, onChange, stats }) {
  const keys = [...new Set([...stats.map(stat => stat.key), ...Object.keys(value), 'SAVING', 'HAPPINESS', 'RISK', 'GOAL', 'WEALTH'])];
  return <div className="behavior-fields"><p className="behavior-help">Số dương để tăng, số âm để giảm. Nhập 0 nếu không đổi. Các chỉ số được game giữ trong giới hạn cho phép.</p><div className="behavior-stats">{keys.map(key => <label key={key}>{stats.find(stat => stat.key === key)?.label || fieldLabel(key)}<input aria-label={`Thay đổi ${key}`} type="number" value={value[key] ?? 0} onChange={event => { const number = Number(event.target.value); if (Number.isFinite(number)) onChange({ ...value, [key]: number }); }} /></label>)}</div></div>;
}

function BehaviorSummary({ section, value, scenes, memoryLabels }) {
  const key = section.key;
  let text = 'Đang sử dụng thiết lập này.';
  if (key === 'setFlags') text = Object.entries(value).length ? `Khi trẻ bấm Tiếp tục: ${Object.entries(value).map(([name, done]) => `${memoryLabels[name] || readableKey(name)} → ${done === true ? 'đã làm' : done === false ? 'chưa làm' : done}`).join('; ')}.` : 'Chưa có việc cần ghi nhớ.';
  if (key === 'effects') text = Object.entries(value).some(([, number]) => number !== 0) ? `Khi đi tiếp: ${Object.entries(value).filter(([, number]) => number !== 0).map(([name, number]) => `${fieldLabel(name)} ${number > 0 ? '+' : ''}${number}`).join(', ')}.` : 'Các chỉ số giữ nguyên.';
  if (key === 'requiredInspections') text = value.length ? `Trẻ cần mở ${value.length} nội dung đã chọn trước khi dùng nút Tiếp tục.` : 'Không yêu cầu mở thông tin trước.';
  if (key === 'reviewAction') text = value.targetSceneId ? `Khi có câu trả lời bị khóa, nút “${value.label || 'Xem lại'}” mở ${sceneLabel(scenes.find(scene => scene.id === value.targetSceneId))}.` : 'Chọn cảnh chứa dữ kiện để nút quay lại hoạt động.';
  if (key === 'marketSettlement') text = value ? 'Khi đi tiếp, ví được cập nhật theo kết quả đầu tư của Chương 8.' : 'Không cập nhật ví ở cảnh này.';
  return <p className="behavior-result"><ArrowRight size={16} /><span>{text}</span></p>;
}

export default function SceneBehaviorDialog({ scene, chapter, scenes = [], stats = [], onSave, onClose, onPickImage }) {
  const [draft, setDraft] = useState(() => structuredClone(Object.fromEntries(Object.entries(scene).filter(([key]) => key in SCENE_DEFAULTS))));
  const [error, setError] = useState('');
  const [edited, setEdited] = useState(new Set());
  const [memoryLabels, setMemoryLabels] = useState(() => Object.fromEntries(conditionActions(scenes).filter(action => action.var.startsWith('flag:')).map(action => [action.var.slice(5), action.label])));
  const nameMemory = (key, label) => setMemoryLabels(old => ({ ...old, [key]: label }));
  const sections = behaviorSections(scene, chapter);
  const patch = (key, value) => { setDraft(old => ({ ...old, [key]: value })); setEdited(old => new Set([...old, key])); setError(''); };
  const remove = key => { setDraft(old => { const next = { ...old }; delete next[key]; return next; }); setError(''); };
  const save = () => {
    if (draft.reviewAction && !scenes.some(item => item.id === draft.reviewAction.targetSceneId && item.id !== scene.id)) return setError('Hãy chọn cảnh cần quay lại trong mục “Cho trẻ quay lại xem dữ kiện”, hoặc tắt mục đó.');
    if (draft.requiredInspections?.some(id => !scenes.some(item => item.inspect?.id === id))) return setError('Có nội dung bắt buộc không còn trong chương. Bỏ yêu cầu đó trước khi áp dụng.');
    const next = structuredClone(draft);
    for (const key of ['setFlags', 'effects']) if (edited.has(key) && next[key] && !Object.values(next[key]).some(value => key === 'effects' ? value !== 0 : true)) delete next[key];
    onSave(next);
  };
  const renderFields = key => {
    const value = draft[key];
    if (key === 'setFlags') return <MemoryEditor value={value} onChange={next => patch(key, next)} scenes={scenes} labels={memoryLabels} onLabel={nameMemory} />;
    if (key === 'effects') return <StatEditor value={value} onChange={next => patch(key, next)} stats={stats} />;
    if (key === 'requiredInspections') return <InspectionEditor value={value} onChange={next => patch(key, next)} scenes={scenes} currentId={scene.id} />;
    if (key === 'reviewAction') return <div className="behavior-fields"><label className="content-form-field">Chữ trên nút quay lại<input aria-label="Chữ trên nút quay lại" value={value.label || ''} onChange={event => patch(key, { ...value, label: event.target.value })} /></label><SceneTarget value={value.targetSceneId} onChange={id => patch(key, { ...value, targetSceneId: id })} scenes={scenes} currentId={scene.id} /></div>;
    if (key === 'choiceGroup') return <label className="content-form-field">Tên nhóm dùng chung<input value={value} aria-label="Tên nhóm quyết định" onChange={event => patch(key, event.target.value)} placeholder="Ví dụ: lua_chon_cong_viec" /><small>Các cảnh có cùng tên nhóm sẽ dùng chung một quyết định. Để trống để cảnh này có quyết định riêng.</small></label>;
    if (key === 'activity') return <label className="content-form-field">Bé sẽ trả lời bài nào?<select aria-label="Mẫu bài suy ngẫm" value={value} onChange={event => patch(key, event.target.value)}><option value="reflection1">Nhìn lại lý do chọn và cách kiểm tra</option><option value="reflection2">Việc sẽ làm và thời hạn thực hiện</option></select></label>;
    if (key === 'marketSettlement') return <label className="behavior-check"><input type="checkbox" checked={Boolean(value)} onChange={event => patch(key, event.target.checked)} /><span>Cập nhật ví khi trẻ đi tiếp ở cảnh này</span></label>;
    if (key === 'marketText') return <div className="behavior-fields">{['up', 'down', 'flat'].map(market => <label className="content-form-field" key={market}>{fieldLabel(market)}<textarea rows={3} value={value[market] || ''} onChange={event => patch(key, { ...value, [market]: event.target.value })} /></label>)}</div>;
    if (key === 'completionOption') return <div className="behavior-fields"><SceneTarget label="Cảnh sau khi nộp bài" value={value.nextSceneId} onChange={id => patch(key, { ...value, nextSceneId: id })} scenes={scenes} currentId={scene.id} /><h4>Việc cần ghi nhớ sau khi nộp bài</h4><MemoryEditor value={value.setFlags || {}} onChange={flags => patch(key, { ...value, setFlags: flags })} scenes={scenes} labels={memoryLabels} onLabel={nameMemory} /><details className="behavior-technical"><summary>Các thiết lập khác đã có của lần nộp bài</summary><ContentForm value={Object.fromEntries(Object.entries(value).filter(([name]) => !['nextSceneId', 'setFlags'].includes(name)))} onChange={next => patch(key, { ...Object.fromEntries(Object.entries(value).filter(([name]) => ['nextSceneId', 'setFlags'].includes(name))), ...next })} scenes={scenes} stats={stats} onPickImage={onPickImage} /></details></div>;
    return <ContentForm value={value} displayValue={personalizationDisplay(value, chapter?.personalization?.tokens)} name={key} sample={scene[key]} scenes={scenes} stats={stats} onPickImage={onPickImage} onChange={next => patch(key, next)} />;
  };
  const renderSection = section => {
    const enabled = Object.hasOwn(draft, section.key);
    return <section className={`behavior-section behavior-task ${enabled ? 'is-enabled' : ''}`} key={section.key}>
      <label className="behavior-task-toggle"><input type="checkbox" role="switch" aria-label={section.title} checked={enabled} onChange={event => event.target.checked ? patch(section.key, behaviorValue(section.key)) : remove(section.key)} />
        <span><strong>{section.title}</strong><small>{section.help}</small></span><span className={`behavior-status ${enabled ? 'is-on' : ''}`}>{enabled ? 'Đang bật' : 'Đang tắt'}</span>
      </label>
      {enabled && <div className="behavior-section-body"><p className="behavior-example">{section.example}</p>{renderFields(section.key)}<BehaviorSummary section={section} value={draft[section.key]} scenes={scenes} memoryLabels={memoryLabels} /></div>}
    </section>;
  };
  const special = sections.filter(section => section.special);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent layout="studio-content" className="studio-dialog content-authoring-dialog scene-behavior-dialog" aria-describedby="scene-behavior-description">
    <header><DialogTitle className="studio-dialog-title">Điều kiện đi tiếp &amp; kết quả</DialogTitle><p id="scene-behavior-description">Trước khi sang cảnh sau, trẻ cần làm gì? Khi đi tiếp, điểm số và tiến trình thay đổi thế nào?</p></header>
    <div className="content-authoring-body behavior-body">
      <div className="behavior-scene"><span>{TYPE_LABEL[typeOf(scene)] || scene.type}</span><strong>{sceneLabel(scene)}</strong></div>
      <div className="behavior-default"><strong>Bạn muốn thêm yêu cầu hoặc kết quả nào?</strong><p>Bật đúng việc bạn cần rồi điền nội dung xuất hiện bên dưới. Tắt một mục để bỏ thiết lập đó.</p><p>{scene.type === 'choice' || scene.options?.length ? 'Với câu hỏi lựa chọn, điểm và việc ghi nhớ được chỉnh riêng trong từng câu trả lời.' : ['activity', 'reflection'].includes(scene.type) ? 'Bài suy ngẫm có thiết lập riêng sau khi trẻ nộp bài, ở nhóm bên dưới.' : 'Nếu không bật các mục bên dưới, trẻ đi tiếp bình thường; cảnh này không tự cộng/trừ điểm hay ghi nhớ thêm việc nào.'}</p></div>
      {(scene.type === 'choice' || scene.options?.length > 0) && <p className="behavior-warning">Với cảnh có câu trả lời, hãy chỉnh hành động và điểm trong từng lựa chọn. Các thay đổi ở nút Tiếp tục không áp dụng khi trẻ chọn câu trả lời.</p>}
      <div className="behavior-section-list">{sections.filter(section => !section.special).sort((a, b) => ['requiredInspections', 'effects', 'setFlags', 'reviewAction'].indexOf(a.key) - ['requiredInspections', 'effects', 'setFlags', 'reviewAction'].indexOf(b.key)).map(renderSection)}</div>
      {!!special.length && <details className="behavior-special" open={special.some(section => Object.hasOwn(draft, section.key))}><summary>Thiết lập khác ({special.filter(section => Object.hasOwn(draft, section.key)).length} đang dùng)<small>Báo cáo học tập, bài suy ngẫm và các cảnh có chức năng riêng</small></summary><div className="behavior-section-list">{special.map(renderSection)}</div></details>}
    </div>
    <footer>{error && <p role="alert" className="studio-error">{error}</p>}<div className="studio-dialog-actions"><span className="studio-muted">Áp dụng xong, bấm Lưu nháp để lưu chương.</span><button type="button" onClick={onClose}>Hủy</button><button type="button" className="is-primary" onClick={save}><Check size={16} />Áp dụng cho cảnh</button></div></footer>
  </DialogContent></Dialog>;
}
