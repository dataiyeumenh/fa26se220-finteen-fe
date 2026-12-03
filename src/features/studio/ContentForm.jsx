import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ImagePlus, Plus, Trash2 } from 'lucide-react';
import ConditionFields from './ConditionFields';
import { CHILD_DEFAULTS, defaultListItem, fieldLabel, remapOwnedIds, authoringKey } from './authoringModel';
import { conditionActions, questionsOf, sceneLabel } from './storyOps';
import SpritesEditor from './SpritesEditor';

const MEDIA = /^(image|src|picture|popupImage|characterSprite|[A-Za-z]+Image)$/;
const ENUMS = {
  layout: [['cards', 'Thẻ thông tin'], ['phone', 'Điện thoại']],
  activity: [['reflection1', 'Nhìn lại lý do chọn'], ['reflection2', 'Việc sẽ làm và thời hạn']],
  chapterId: Array.from({ length: 8 }, (_, i) => [`CH0${i + 1}`, `Chương ${i + 1}`]),
  mode: [['portfolio', 'Phân bổ đầu tư'], ['claims', 'Kiểm tra quảng cáo'], ['planner', 'Lập kế hoạch tháng']],
  op: [['==', 'Bằng'], ['!=', 'Khác'], ['>=', 'Từ mức'], ['>', 'Lớn hơn'], ['<=', 'Không quá'], ['<', 'Nhỏ hơn']],
  category: [['NEEDS', 'Cần'], ['WANTS', 'Muốn']],
};
const MAPS = new Set(['setFlags', 'effects', 'deltaStats', 'initialStats', 'evidenceScores', 'reflectionEvidenceScores', 'choiceGroupMaxima', 'values', 'marketText', 'rubric']);
const IMAGE_HELP = 'Chọn ảnh từ kho tài nguyên';
const ENDING_VARIABLES = [['choicePercent', 'Tỷ lệ điểm lựa chọn'], ['learningScore', 'Điểm học tập'], ['evidenceScore', 'Tổng điểm I / C / P'], ['reflectionScore', 'Điểm suy ngẫm'], ['miniGameNeedsPractice', 'Cần luyện thêm mini-game', true], ['miniGameCompleted', 'Đã hoàn thành thực hành', true], ['miniGameGoalEligible', 'Đạt yêu cầu thực hành', true], ['reflectionCompleted', 'Đã hoàn thành suy ngẫm', true], ['coreCalculationsCorrect', 'Các phép tính trọng tâm đúng', true], ['gameFlag', 'Hành động được chọn cuối cùng', 'text']];

function ReportCondition({ value, onChange, scenes, readOnly }) {
  const terms = value ? value.split('&&').map(term => term.trim()) : [];
  const flags = conditionActions(scenes).filter(action => action.var.startsWith('flag:')).map(action => [`flags.${action.var.slice(5)}`, action.label]);
  const choices = [...flags, ...ENDING_VARIABLES.map(([id, label, type]) => [id, type === true ? label : type === 'text' ? 'Có hành động được chọn cuối cùng' : `Có ${label.toLowerCase()}`])];
  const set = next => onChange(next.join(' && '));
  return <section className="content-form-list"><h3>Điều kiện hiển thị</h3>{!terms.length && <p className="studio-muted">Luôn hiển thị.</p>}{terms.map((term, index) => { const key = term.replace(/^!/, ''); return <div key={index} className="content-form-item-tools"><label>Hiển thị khi<select aria-label={`Yêu cầu báo cáo ${index + 1}`} disabled={readOnly} value={key} onChange={event => set(terms.map((old, i) => i === index ? `${term.startsWith('!') ? '!' : ''}${event.target.value}` : old))}>{!choices.some(([id]) => id === key) && <option value={key}>{key}</option>}{choices.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><label><input type="checkbox" disabled={readOnly} checked={term.startsWith('!')} onChange={event => set(terms.map((old, i) => i === index ? `${event.target.checked ? '!' : ''}${key}` : old))} />Chưa xảy ra</label><button type="button" disabled={readOnly} onClick={() => set(terms.filter((_, i) => i !== index))}>Bỏ yêu cầu</button></div>; })}<button type="button" disabled={readOnly} onClick={() => set([...terms, choices[0]?.[0] || 'miniGameNeedsPractice'])}><Plus size={15} />Thêm yêu cầu</button></section>;
}

/** Typed forms preserve unknown fields and data types; users never need to write object/array syntax. */
export default function ContentForm({ value, onChange, name = '', label, defaults = {}, scenes = [], stats = [], onPickImage, depth = 0, readOnly = false, ownerKey = '', typedValue = false, endingChoices = [], sample, displayValue, gameKind, roundChoices = [] }) {
  const [newKey, setNewKey] = useState('');
  const [mapError, setMapError] = useState('');
  const title = label || fieldLabel(name);
  const refs = /^(nextSceneId|onPassSceneId|targetSceneId|reviewSceneId|planResultFrom|requiredInspections|requiredGameIds|priorityOrder)$/;
  const choices = name === 'priorityOrder' ? endingChoices.map(ending => [ending.id, ending.title || ending.id]) : name === 'requiredInspections'
    ? scenes.filter(scene => scene.inspect).map(scene => [scene.inspect.id, `${sceneLabel(scene)} · ${scene.inspect.buttonText}`])
    : name === 'requiredGameIds' ? scenes.filter(scene => scene.game).map(scene => [scene.game.id, sceneLabel(scene)])
    : name === 'planResultFrom' ? scenes.filter(scene => scene.game?.config?.mode === 'planner').map(scene => [scene.id, sceneLabel(scene)])
    : scenes.map(scene => [scene.id, sceneLabel(scene)]);

  if (value == null || typeof value !== 'object') {
    if (name === 'when') return <ReportCondition value={value || ''} onChange={onChange} scenes={scenes} readOnly={readOnly} />;
    if (!typedValue && ['eq', 'value'].includes(name)) return <div className="content-form-object"><label className="content-form-field">Loại đáp án<select aria-label={`Loại ${title}`} disabled={readOnly} value={typeof value} onChange={event => onChange(event.target.value === 'number' ? 0 : event.target.value === 'boolean' ? true : '')}><option value="string">Chữ / mã phương án</option><option value="number">Con số</option><option value="boolean">Có / Không</option></select></label><ContentForm value={value ?? ''} name={name} label={title} onChange={onChange} typedValue readOnly={readOnly} /></div>;
    if (typeof value === 'boolean') return <label className="content-form-toggle"><input type="checkbox" disabled={readOnly} checked={value} onChange={event => onChange(event.target.checked)} />{title}</label>;
    if (typeof value === 'number') return <label className="content-form-field">{title}<input type="number" aria-label={title} disabled={readOnly} value={value} onChange={event => { const number = Number(event.target.value); if (Number.isFinite(number)) onChange(number); }} /></label>;
    if (MEDIA.test(name)) return <figure className="content-form-image"><figcaption>{title}</figcaption>{(displayValue ?? value) && <img src={displayValue ?? value} alt={title} />}<button type="button" disabled={readOnly} onClick={() => onPickImage?.(url => onChange(url))}><ImagePlus size={16} />{IMAGE_HELP}</button></figure>;
    const enums = ENUMS[name] && (!['mode', 'category'].includes(name) || ENUMS[name].some(([key]) => key === value)) ? ENUMS[name] : null;
    if (enums || refs.test(name)) return <label className="content-form-field">{title}<select aria-label={title} disabled={readOnly} value={value || ''} onChange={event => onChange(event.target.value || null)}><option value="">Chưa chọn</option>{value && !(enums || choices).some(([key]) => key === value) && <option value={value}>Giá trị đang dùng: {value}</option>}{(enums || choices).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
    if (name === 'id') return <details className="content-form-id"><summary>Mã định danh</summary><code>{value}</code></details>;
    if (name === 'kind') return <p className="content-form-id">Loại trò chơi: <strong>{value}</strong></p>;
    return <label className="content-form-field">{title}<textarea rows={['text', 'storyText', 'dataText', 'description', 'message'].includes(name) ? 3 : 2} aria-label={title} disabled={readOnly} value={displayValue ?? value ?? ''} onChange={event => onChange(event.target.value)} /></label>;
  }
  if (name === 'sprites') return <SpritesEditor value={value} displayValue={displayValue} onChange={onChange} onPickImage={onPickImage} readOnly={readOnly} scenes={scenes} />;
  if (Array.isArray(value)) {
    const fixedGame = ['LOAN_DETECTIVE', 'SCAM_OR_SAFE'].includes(gameKind);
    if (fixedGame && name === 'rounds' && value.every(item => typeof item === 'number') && roundChoices.length) {
      const first = value[0] ?? 0, last = value.at(-1) ?? first;
      const setRange = (from, to) => onChange(Array.from({ length: to - from + 1 }, (_, i) => from + i));
      return <section className="content-form-object"><h3>Các vòng chơi</h3><p className="studio-muted">Chọn khoảng vòng theo cơ chế của mẫu. Nội dung từng vòng được chỉnh ở các nhóm bên dưới.</p><label className="content-form-field">Bắt đầu từ vòng<select aria-label="Vòng bắt đầu" disabled={readOnly} value={first} onChange={event => setRange(Number(event.target.value), Math.max(Number(event.target.value), last))}>{roundChoices.map(([key, text]) => <option value={key} key={key}>{text}</option>)}</select></label><label className="content-form-field">Kết thúc ở vòng<select aria-label="Vòng kết thúc" disabled={readOnly} value={last} onChange={event => setRange(Math.min(first, Number(event.target.value)), Number(event.target.value))}>{roundChoices.map(([key, text]) => <option value={key} key={key}>{text}</option>)}</select></label></section>;
    }
    const fixedList = (gameKind === 'SMART_SHOPPING' && name === 'steps') || (fixedGame && name === 'rounds');
    if (ownerKey === 'facts' && value.every(item => typeof item !== 'object')) return <div className="content-form-object">{value.map((item, index) => <ContentForm key={index} name="" label={index === 0 ? 'Tên dữ kiện' : 'Giá trị'} value={item} readOnly={readOnly} onChange={next => onChange(value.map((old, i) => i === index ? next : old))} />)}</div>;
    const move = (index, step) => { const next = [...value]; next.splice(index + step, 0, next.splice(index, 1)[0]); onChange(next); };
    return <section className="content-form-list" aria-label={title}><div className="content-form-section-title"><h3>{title} <small>{value.length} mục</small></h3>{!fixedList && <button type="button" disabled={readOnly} onClick={() => onChange([...value, defaultListItem(name, value.length ? value : Array.isArray(sample) ? sample : [])])}><Plus size={15} />Thêm mục</button>}</div>
      {fixedList && <p className="studio-muted">Các bước theo cơ chế của mẫu; bạn có thể chỉnh tên và nội dung từng bước.</p>}
      {!value.length && <p className="studio-muted">Chưa có mục nào. Bấm Thêm mục để bắt đầu.</p>}
      {value.map((item, index) => <details className="content-form-item" key={item?.id || index} open={index === 0}>
        <summary>{index + 1}. {item?.label || item?.title || item?.caption || (typeof item === 'string' ? item : '') || 'Mục nội dung'}</summary>
        <div className="content-form-item-body">{!fixedList && <div className="content-form-item-tools">
          <button type="button" aria-label={`Đưa mục ${index + 1} lên`} disabled={readOnly || index === 0} onClick={() => move(index, -1)}><ArrowUp size={15} /></button>
          <button type="button" aria-label={`Đưa mục ${index + 1} xuống`} disabled={readOnly || index === value.length - 1} onClick={() => move(index, 1)}><ArrowDown size={15} /></button>
          <button type="button" disabled={readOnly} onClick={() => { const next = [...value]; next.splice(index + 1, 0, item && typeof item === 'object' ? remapOwnedIds(item) : item); onChange(next); }}><Copy size={15} />Nhân đôi</button>
          <button type="button" disabled={readOnly} className="is-danger" onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={15} />Xóa mục</button>
        </div>}<ContentForm value={item} onChange={next => onChange(value.map((old, i) => i === index ? next : old))} name={name} label={typeof item === 'object' ? undefined : `Nội dung mục ${index + 1}`} defaults={CHILD_DEFAULTS[name]} scenes={scenes} stats={stats} onPickImage={onPickImage} depth={depth + 1} readOnly={readOnly} ownerKey={name} endingChoices={endingChoices} sample={Array.isArray(sample) ? sample.find(old => old?.id && old.id === item?.id) || sample[0] : undefined} displayValue={displayValue?.[index]} gameKind={gameKind} roundChoices={roundChoices} /></div>
      </details>)}
    </section>;
  }
  if ((name === 'condition' || name === 'when') && ('all' in value || 'any' in value || 'var' in value)) return <fieldset className="content-form-condition" disabled={readOnly}><legend>{title}</legend><ConditionFields condition={value} onChange={onChange} scenes={scenes} stats={stats} questions={questionsOf(scenes)} variables={ownerKey === 'endings' ? ENDING_VARIABLES : []} /></fieldset>;
  const additions = { ...(sample && !Array.isArray(sample) && typeof sample === 'object' ? sample : {}), ...defaults };
  const candidates = Object.keys(additions).filter(key => !['variants', 'voiceUrl'].includes(key) && !Object.hasOwn(value, key));
  return <div className={`content-form-object ${depth === 0 ? 'is-root' : ''}`}>
    {Object.entries(value).filter(([key]) => key !== 'variants' && key !== 'voiceUrl').map(([key, child]) => <div key={key} className="content-form-property">
      {child && typeof child === 'object' ? <details open={Array.isArray(child) || depth < 1} className={`content-form-group ${Array.isArray(child) ? 'is-collection' : ''}`}><summary>{fieldLabel(key)}</summary><ContentForm value={child} name={key} defaults={CHILD_DEFAULTS[key] || {}} scenes={scenes} stats={stats} onPickImage={onPickImage} depth={depth + 1} readOnly={readOnly} ownerKey={name || ownerKey} endingChoices={name === 'endingRules' ? value.endings || [] : endingChoices} sample={sample?.[key]} displayValue={displayValue?.[key]} gameKind={gameKind} roundChoices={roundChoices} onChange={next => onChange({ ...value, [key]: next, ...(name === 'endingRules' && key === 'endings' && (value.endings || []).map(item => item.id).join() !== next.map(item => item.id).join() ? { priorityOrder: next.map(item => item.id) } : {}) })} /></details>
        : <ContentForm value={child} name={key} scenes={scenes} stats={stats} onPickImage={onPickImage} depth={depth + 1} readOnly={readOnly} displayValue={displayValue?.[key]} onChange={next => onChange({ ...value, [key]: next })} />}
      {!['id', 'kind', 'chapterId', 'metadata'].includes(key) && !(gameKind && key === 'config') && !(['LOAN_DETECTIVE', 'SCAM_OR_SAFE', 'SMART_SHOPPING'].includes(gameKind) && ['rounds', 'steps'].includes(key)) && <button type="button" className="content-form-remove" disabled={readOnly} aria-label={`Bỏ ${fieldLabel(key)}`} title={`Bỏ ${fieldLabel(key)}`} onClick={() => { const next = { ...value }; delete next[key]; onChange(next); }}><Trash2 size={14} /></button>}
    </div>)}
    {!!candidates.length && <label className="content-form-add">Thêm nội dung<select aria-label={`Thêm nội dung ${title || 'cấu hình'}`} disabled={readOnly} value="" onChange={event => { if (event.target.value) onChange({ ...value, [event.target.value]: structuredClone(additions[event.target.value]) }); }}><option value="">Chọn nội dung cần thêm</option>{candidates.map(key => <option value={key} key={key}>{fieldLabel(key)}</option>)}</select></label>}
    {MAPS.has(name) && <form className="content-form-map" onSubmit={event => { event.preventDefault(); const key = authoringKey(newKey); if (!/^[A-Za-z][A-Za-z0-9_:-]*$/.test(key)) return setMapError('Tên mục cần bắt đầu bằng chữ.'); if (Object.hasOwn(value, key)) return setMapError('Tên mục này đã có. Hãy chọn tên khác.'); onChange({ ...value, [key]: name === 'setFlags' ? true : name === 'marketText' ? '' : 0 }); setNewKey(''); setMapError(''); }}><label>Tên mục mới<input aria-label={`Tên mục mới trong ${title}`} disabled={readOnly} value={newKey} onChange={event => { setNewKey(event.target.value); setMapError(''); }} placeholder="Ví dụ: Đã xem bảng" /></label><button type="submit" disabled={readOnly || !newKey.trim()}><Plus size={15} />Thêm</button>{mapError && <p className="studio-error" role="alert">{mapError}</p>}</form>}
  </div>;
}
