import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ImagePlus, MousePointer2, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { InspectCardsDialog } from '../../pages/Kid/Dashboard/components/game/ChapterFiveActivities';
import { InspectPaperDialog } from '../../pages/Kid/Dashboard/components/game/InspectPaperDialog';
import { createInspectPreset, INSPECT_PRESETS, NEW_ITEMS, remapOwnedIds, fieldLabel } from './authoringModel';
import { personalizationDisplay } from './variantOps';
import { inspectAt, inspectKind } from './inspectVisualModel';
import ContentForm from './ContentForm';
import HotspotDesigner from './HotspotDesigner';
import './inspect-visual-editor.css';
import InspectCloseBehavior from './InspectCloseBehavior.jsx';
import { editInspectField, personalInspectField } from './inspectEditingScope';

export default function InspectVisualEditor({ value, onChange, defaults, sample, scenes, stats, onPickImage, tokens, background, sceneType, scene, target, onTargetChange, answers, scopeLabel }) {
  const [view, setView] = useState('visual');
  const [trying, setTrying] = useState(false);
  const [closed, setClosed] = useState(false);
  const fieldEditor = useRef(null);
  const [activeCardId, setActiveCardId] = useState(value.cards?.[0]?.id);
  const [selected, setSelected] = useState(value.layout === 'phone' && value.cards?.[0] && !value.cards[0].contacts
    ? { path: ['cards', 0, 'message'], label: 'nội dung tin nhắn', type: 'text' }
    : { path: ['buttonText'], label: 'chữ trên nút mở thông tin', type: 'text' });
  const kind = inspectKind(value);
  const display = personalizationDisplay(value, tokens, answers || {});
  const activeIndex = Math.max(0, value.cards?.findIndex(card => card.id === activeCardId) ?? 0);
  const activeCard = value.cards?.[activeIndex];
  const setField = (path, next) => onChange(editInspectField(value, path, next, answers));
  const select = field => { setSelected(field); setClosed(false); };
  const onActiveCard = id => { setActiveCardId(id); const index = value.cards.findIndex(card => card.id === id); if (!trying) select({ path: ['cards', index, 'label'], label: 'tên mục', type: 'text' }); };
  const editor = { selected, onSelect: field => { select(field); requestAnimationFrame(() => fieldEditor.current?.scrollIntoView({ block: 'nearest' })); }, activeCardId: kind === 'cards' && trying ? activeCardId : activeCard?.id, onActiveCard, readOnly: trying };
  const raw = inspectAt(value, selected.path);
  const resolved = inspectAt(display, selected.path);
  const selectedPersonal = Boolean(answers && personalInspectField(selected.path, resolved));
  const resetSelection = () => select({ path: ['buttonText'], label: 'chữ trên nút mở thông tin', type: 'text' });
  const replace = mode => {
    const next = createInspectPreset(value, mode);
    onChange(next); setActiveCardId(next.cards?.[0]?.id); setTrying(false); setClosed(false); resetSelection();
  };
  const setList = (path, list) => { setField(path, list); resetSelection(); };
  const addCard = contacts => {
    const card = contacts ? createInspectPreset(value, 'phone').cards[1] : kind === 'phone' ? createInspectPreset(value, 'phone').cards[0] : NEW_ITEMS.cards();
    const index = value.cards?.length || 0;
    setField(['cards'], [...(value.cards || []), card]); setActiveCardId(card.id);
    select({ path: ['cards', index, 'label'], label: 'tên mục', type: 'text' });
  };
  const list = (path, title, entries, create, primary = 'label') => <section className="inspect-visual-list" aria-label={title}>
    <div><h4>{title}</h4><button type="button" onClick={create}><Plus size={14} />Thêm</button></div>
    {entries.map((entry, index) => <div key={entry.id || index} className="inspect-visual-list-row">
      <button type="button" aria-label={`Chọn ${title.toLowerCase()} ${index + 1}`} className="inspect-visual-item-name" onClick={() => { if (path[0] === 'cards' && path.length === 1) setActiveCardId(entry.id); select({ path: [...path, index, primary], label: `${fieldLabel(primary).toLowerCase()} ${index + 1}`, type: primary === 'src' ? 'image' : 'text' }); }}>{primary !== 'src' && (inspectAt(display, [...path, index, primary]) || entry[primary]) || `${title} ${index + 1}`}</button>
      <div className="inspect-visual-item-actions">
        <button type="button" aria-label={`Đưa mục ${index + 1} lên`} disabled={index === 0} onClick={() => { const next = [...entries]; next.splice(index - 1, 0, next.splice(index, 1)[0]); setList(path, next); }}><ArrowUp size={13} /></button>
        <button type="button" aria-label={`Đưa mục ${index + 1} xuống`} disabled={index === entries.length - 1} onClick={() => { const next = [...entries]; next.splice(index + 1, 0, next.splice(index, 1)[0]); setList(path, next); }}><ArrowDown size={13} /></button>
        <button type="button" aria-label={`Nhân đôi mục ${index + 1}`} onClick={() => { const next = [...entries]; next.splice(index + 1, 0, remapOwnedIds(entry)); setList(path, next); }}><Copy size={13} /></button>
        <button type="button" aria-label={`Xóa mục ${index + 1}`} onClick={() => setList(path, entries.filter((_, i) => i !== index))}><Trash2 size={13} /></button>
      </div>
    </div>)}
  </section>;
  const usableCards = value.layout !== 'phone' || value.cards?.length > 0;
  return <div className="inspect-visual-editor">
    <p className="inspect-scope-note">{answers ? <><strong>Đang xem: {scopeLabel}.</strong> Chữ và ảnh sửa trên màn hình được lưu riêng cho nhóm đang chọn (theo chiều cá nhân hóa của từng trường). Vùng bấm, cảnh đích, cách đi tiếp và việc thêm/xóa mục dùng chung cho mọi bé.</> : <><strong>Đang sửa bản gốc.</strong> Các nhóm chưa có chữ/ảnh riêng sẽ theo bản gốc; nội dung riêng đã có được giữ lại. Vùng bấm và cách đi tiếp dùng chung cho mọi nhóm.</>}</p>
    <div className="inspect-editor-tabs" role="tablist" aria-label="Cách soạn nội dung mở ra">
      <button type="button" role="tab" aria-selected={view === 'visual'} onClick={() => setView('visual')}><Pencil size={15} />Sửa trên màn hình</button>
      {['inspect', 'scene', 'cutscene'].includes(sceneType) && <button type="button" role="tab" aria-selected={view === 'hotspot'} onClick={() => setView('hotspot')}>Vùng bấm trên ảnh nền</button>}
      <button type="button" role="tab" aria-selected={view === 'advanced'} onClick={() => setView('advanced')}>Dữ liệu nâng cao</button>
    </div>
    {view === 'hotspot' ? <div className='inspect-hotspot-editor studio-dialog'><HotspotDesigner value={value.hotspot} background={background} legacyFallback={['inspect', 'scene', 'cutscene'].includes(sceneType)} onChange={hotspot => { const next = { ...value }; if (hotspot) next.hotspot = hotspot; else delete next.hotspot; onChange(next); }} /><InspectCloseBehavior scene={scene} scenes={scenes} inspect={value} target={target} onChange={enabled => setField(['autoNextSceneOnClose'], enabled)} onTargetChange={onTargetChange} /></div> : view === 'advanced' ? <div className="inspect-editor-advanced studio-dialog"><p className="studio-muted">Các trường cấu trúc và hành vi bổ sung dùng chung của bản gốc. Đổi chữ và ảnh ở “Sửa trên màn hình” để thấy kết quả ngay.</p>{value.hotspot && <HotspotDesigner value={value.hotspot} background={background} legacyFallback={['inspect', 'scene', 'cutscene'].includes(sceneType)} onChange={hotspot => setField(['hotspot'], hotspot)} />}<ContentForm value={value} onChange={onChange} defaults={defaults} sample={sample} displayValue={personalizationDisplay(value, tokens)} scenes={scenes} stats={stats} onPickImage={onPickImage} /></div> : <>
      <div className="inspect-visual-toolbar"><span><MousePointer2 size={16} />{trying ? 'Bấm các mục như lúc trẻ chơi.' : 'Bấm vào chữ hoặc ảnh trong game để chọn phần cần sửa.'}</span><button type="button" onClick={() => { setTrying(!trying); setClosed(false); setActiveCardId(!trying && kind === 'cards' ? undefined : value.cards?.[0]?.id); }}>{trying ? <Pencil size={15} /> : <Play size={15} />}{trying ? 'Trở lại chỉnh sửa' : 'Thử thao tác'}</button></div>
      <div className="inspect-visual-layout">
        <div className={`inspect-visual-preview is-${kind}`} aria-label="Màn hình nội dung trong game">
          {closed ? <div className="inspect-preview-empty"><p>Cửa sổ đã đóng như trong game.</p><button type="button" onClick={() => setClosed(false)}>Mở lại</button></div> : !usableCards ? <div className="inspect-preview-empty"><p>Chưa có mục nào trong điện thoại.</p><button type="button" onClick={() => addCard(false)}>Thêm tin nhắn</button></div> : value.cards ? <InspectCardsDialog key={`${kind}-${trying}`} inspect={display} editor={editor} onClose={() => setClosed(true)} /> : <InspectPaperDialog inspect={display} editor={editor} onClose={() => setClosed(true)} />}
          {kind === 'plan' && <p className="inspect-plan-note">Kết quả ở đây được lấy từ bài lập kế hoạch khi trẻ chơi. Dùng Chơi thử chương để xem số liệu theo lựa chọn thực tế.</p>}
        </div>
        <aside className="inspect-visual-properties" aria-label="Sửa phần đang chọn">
          <fieldset className="inspect-properties-group" disabled={trying}>
          <label className="content-form-field">Chữ trên nút mở thông tin<input aria-label="Chữ trên nút mở thông tin" value={display.buttonText || ''} onChange={event => setField(['buttonText'], event.target.value)} /></label>
          {trying ? <p className="inspect-selection-help">Bạn đang thử thao tác. Bấm “Trở lại chỉnh sửa” để chọn và sửa nội dung.</p> : <section ref={fieldEditor} className="inspect-selected-field"><h3>Đang sửa: {selected.label}</h3>{selected.type === 'image' ? <>{resolved && <img src={resolved} alt={selected.label} />}<button type="button" onClick={() => onPickImage(url => setField(selected.path, url))}><ImagePlus size={16} />Chọn ảnh từ kho</button></> : <label className="content-form-field">{selected.label}{selected.type === 'number' || typeof raw === 'number' ? <input aria-label={`Sửa ${selected.label}`} type="number" value={raw ?? 0} onChange={event => { const number = Number(event.target.value); if (Number.isFinite(number)) setField(selected.path, number); }} /> : <textarea aria-label={`Sửa ${selected.label}`} rows={selected.path.at(-1) === 'message' ? 7 : 4} value={resolved ?? ''} onChange={event => setField(selected.path, event.target.value)} />}</label>}<small>{selectedPersonal ? 'Nội dung riêng cho nhóm đang chọn. Để trống để dùng lại bản gốc.' : answers ? 'Giá trị này dùng chung. Sửa ở đây sẽ cập nhật bản gốc và mọi nhóm bé.' : 'Thay đổi hiển thị ngay trên màn hình bên cạnh.'}</small></section>}
          <div className="inspect-visual-structure">{answers && <p className="inspect-selection-help">Danh sách mục dùng chung: thêm, xóa, nhân đôi hoặc đổi thứ tự sẽ áp dụng cho mọi nhóm bé.</p>}
            {['phone', 'cards'].includes(kind) && <>{list(['cards'], kind === 'phone' ? 'Các mục điện thoại' : 'Các thẻ thông tin', value.cards || [], () => addCard(false))}{kind === 'phone' && <button type="button" onClick={() => addCard(true)}><Plus size={15} />Thêm mục danh bạ</button>}</>}
            {kind === 'phone' && activeCard?.contacts && list(['cards', activeIndex, 'contacts'], 'Liên hệ', activeCard.contacts, () => setField(['cards', activeIndex, 'contacts'], [...activeCard.contacts, NEW_ITEMS.contacts()]), 'name')}
            {kind === 'gallery' && list(['popupImages'], 'Ảnh', value.popupImages || [], () => onPickImage(url => setField(['popupImages'], [...(value.popupImages || []), { ...NEW_ITEMS.popupImages(), src: url }])), 'caption')}
            {kind === 'cashflows' && list(['cashflows'], 'Tình huống', value.cashflows, () => setField(['cashflows'], [...value.cashflows, NEW_ITEMS.cashflows()]))}
            {value.shared ? <div className="inspect-visual-extra"><button type="button" onClick={() => setField(['shared', 'items'], [...value.shared.items, 'Nội dung mới'])}><Plus size={14} />Thêm dòng thông báo</button><button type="button" onClick={() => { const next = { ...value }; delete next.shared; onChange(next); resetSelection(); }}>Bỏ thông báo chung</button></div> : ['phone', 'cards'].includes(kind) && <button type="button" onClick={() => setField(['shared'], { label: 'Thông báo', items: ['Nội dung thông báo'] })}><Plus size={14} />Thêm thông báo chung</button>}
            {activeCard && kind === 'cards' && <button type="button" onClick={() => onPickImage(url => setField(['cards', activeIndex, 'image'], url))}><ImagePlus size={15} />Đổi ảnh thẻ đang mở</button>}
            {kind === 'plan' && <label className="content-form-field">Lấy kết quả từ cảnh<select value={value.planResultFrom || ''} onChange={event => setField(['planResultFrom'], event.target.value)}><option value="">Chọn bài lập kế hoạch</option>{scenes.filter(scene => scene.game?.config?.mode === 'planner').map(scene => <option key={scene.id} value={scene.id}>{scene.title || scene.game.title}</option>)}</select></label>}
          </div>
          <InspectCloseBehavior scene={scene} scenes={scenes} inspect={value} target={target} onChange={enabled => setField(['autoNextSceneOnClose'], enabled)} onTargetChange={onTargetChange} />
          <details className="inspect-change-layout"><summary>Đổi kiểu trình bày</summary><p>Chọn kiểu mới sẽ thay nội dung đang soạn. Bấm Hủy ở cuối cửa sổ để giữ bản trước.</p><label className="content-form-field">Kiểu nội dung<select aria-label="Kiểu nội dung mở khi bấm" value="" onChange={event => { if (event.target.value) replace(event.target.value); }}><option value="">Giữ nội dung đang soạn</option>{INSPECT_PRESETS.map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label></details>
          </fieldset>
        </aside>
      </div>
    </>}
  </div>;
}
