import { useId, useRef, useState } from 'react';
import { BookOpen, ChartNoAxesCombined, Flag, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../components/ui/dialog';
import ContentForm from './ContentForm';
import { CHAPTER_DEFAULTS, CHILD_DEFAULTS, fieldLabel, normalizeEndings } from './authoringModel';
import { personalizationDisplay } from './variantOps';
import './content-authoring.css';
import './chapter-settings.css';

const SECTIONS = [
  { id: 'general', title: 'Thông tin chung', hint: 'Mục tiêu và điểm khởi đầu', icon: BookOpen },
  { id: 'characters', title: 'Nhân vật', hint: 'Hình ảnh và nét mặt', icon: Users },
  { id: 'endings', title: 'Kết thúc', hint: 'Lời kết và điều kiện', icon: Flag },
  { id: 'report', title: 'Báo cáo kết quả', hint: 'Cách chấm và nhận xét', icon: ChartNoAxesCombined },
];
const omit = (object, keys) => Object.fromEntries(Object.entries(object || {}).filter(([key]) => !keys.includes(key)));

function SettingsCard({ title, hint, children }) {
  return <section className="chapter-settings-card"><div className="chapter-settings-card-head"><h3>{title}</h3>{hint && <p>{hint}</p>}</div>{children}</section>;
}

export default function ChapterSettingsDialog({ value, scenes = [], stats = [], tokens, onPickImage, onSave, onClose }) {
  const [draft, setDraft] = useState(() => structuredClone(value));
  const [active, setActive] = useState('general');
  const [error, setError] = useState('');
  const id = useId();
  const bodyRef = useRef(null);
  const tabRefs = useRef([]);
  const patch = (key, next) => { setError(''); setDraft(old => ({ ...old, [key]: next })); };
  const metadata = draft.metadata || {};
  const setMetadata = (key, next) => patch('metadata', { ...metadata, [key]: next });
  const numberField = (key, label, object, onChange, hint, extra = {}) => <label className="chapter-settings-field">{label}<input type="number" aria-label={label} value={object[key] ?? ''} {...extra} onChange={event => {
    const next = { ...object };
    if (event.target.value === '') delete next[key];
    else next[key] = Number(event.target.value);
    onChange(next);
  }} />{hint && <small>{hint}</small>}</label>;
  const apply = () => {
    if (!draft.title?.trim()) { setActive('general'); setError('Nhập tên chương trước khi áp dụng.'); return; }
    if (['choices', 'miniGame', 'reflection'].some(key => draft.endingReport?.weights?.[key] != null && (!Number.isFinite(draft.endingReport.weights[key]) || draft.endingReport.weights[key] < 0 || draft.endingReport.weights[key] > 1))) { setActive('report'); setError('Mỗi tỷ trọng đánh giá cần nằm trong khoảng 0% đến 100%.'); return; }
    const invalid = bodyRef.current?.querySelector('input:invalid');
    if (invalid) { invalid.reportValidity(); return; }
    onSave(normalizeEndings(draft));
  };
  const form = (name, current, defaults, onChange, label) => <ContentForm value={current} name={name} label={label} defaults={defaults} scenes={scenes} stats={stats} endingChoices={draft.endingRules?.endings || []} onPickImage={onPickImage} displayValue={personalizationDisplay(current, tokens)} onChange={onChange} />;
  const statKeys = [...new Set([...Object.keys(CHAPTER_DEFAULTS.initialStats), ...Object.keys(draft.initialStats || {}), ...stats.map(stat => stat.key)])];
  const advancedMetadata = omit(metadata, ['goalDescription', 'targetAge']);
  const report = draft.endingReport;
  const section = SECTIONS.find(item => item.id === active);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent layout="studio-content" className="content-authoring-dialog studio-dialog chapter-settings-dialog" aria-describedby={`${id}-description`}>
      <header><span className="chapter-settings-eyebrow">NỘI DUNG CHƯƠNG</span><DialogTitle className="studio-dialog-title">Thiết lập chương</DialogTitle><DialogDescription id={`${id}-description`}>Chỉnh thông tin chung, nhân vật và kết quả cuối chương.</DialogDescription></header>
      <div className="chapter-settings-layout">
        <div className="chapter-settings-nav" role="tablist" aria-label="Nhóm thiết lập chương" aria-orientation="vertical">
          {SECTIONS.map((item, index) => <button key={item.id} ref={node => { tabRefs.current[index] = node; }} type="button" role="tab" id={`${id}-tab-${item.id}`} aria-controls={`${id}-panel-${item.id}`} aria-selected={active === item.id} tabIndex={active === item.id ? 0 : -1} onClick={() => setActive(item.id)} onKeyDown={event => {
            const step = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 0;
            if (!step && !['Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? SECTIONS.length - 1 : (index + step + SECTIONS.length) % SECTIONS.length;
            setActive(SECTIONS[next].id); tabRefs.current[next]?.focus();
          }}><item.icon size={19} aria-hidden="true" /><span><strong>{item.title}</strong><small>{item.hint}</small></span></button>)}
        </div>
        <div ref={bodyRef} className="chapter-settings-panel" role="tabpanel" id={`${id}-panel-${active}`} aria-labelledby={`${id}-tab-${active}`} tabIndex={0}>
          <div className="chapter-settings-section-head"><h2>{section.title}</h2><p>{section.hint}</p></div>
          {active === 'general' && <>
            <SettingsCard title="Giới thiệu chương" hint="Thông tin giúp người học hiểu chương này nói về điều gì.">
              <label className="chapter-settings-field">Tên chương<input aria-label="Tên chương" value={draft.title || ''} onChange={event => patch('title', event.target.value)} placeholder="Ví dụ: Tiền đầu tiên" /></label>
              <label className="chapter-settings-field">Mục tiêu chương<textarea rows={3} aria-label="Mục tiêu chương" value={metadata.goalDescription || ''} onChange={event => setMetadata('goalDescription', event.target.value)} placeholder="Sau chương này, người học sẽ biết hoặc làm được điều gì?" /></label>
            </SettingsCard>
            <SettingsCard title="Khi bắt đầu chương" hint="Thiết lập số tiền người học có khi bắt đầu chương.">
              {numberField('initialMoney', 'Số tiền ban đầu (đ)', draft, setDraft, 'Nhập số tiền bằng đồng Việt Nam.', { step: 1 })}
              <details className="chapter-settings-advanced"><summary>Chỉ số ban đầu</summary><p>Giá trị trước khi người học đưa ra lựa chọn. Để trống những chỉ số chưa cần thiết lập.</p><div className="chapter-settings-grid">{statKeys.map(key => <div key={key}>{numberField(key, stats.find(stat => stat.key === key)?.label || fieldLabel(key), draft.initialStats || {}, next => patch('initialStats', next), null, { step: 'any' })}</div>)}</div></details>
            </SettingsCard>
            <details className="chapter-settings-advanced chapter-settings-card"><summary>Luật chơi và mã kiến thức</summary><p>Chỉ chỉnh khi cần thay đổi cách lưu tiến trình, giữ quyết định hoặc liên kết kiến thức.</p>{form('metadata', advancedMetadata, omit(CHILD_DEFAULTS.metadata, ['goalDescription', 'targetAge']), next => patch('metadata', { ...next, ...Object.fromEntries(['goalDescription', 'targetAge'].filter(key => Object.hasOwn(metadata, key)).map(key => [key, metadata[key]])) }))}</details>
          </>}
          {active === 'characters' && <SettingsCard title="Thư viện nhân vật" hint="Thêm nhân vật và ảnh nét mặt để dùng khi soạn từng cảnh.">{form('sprites', draft.sprites || {}, {}, next => patch('sprites', next))}</SettingsCard>}
          {active === 'endings' && <>
            <div className="chapter-settings-note">Mỗi kết thúc gồm lời kết và điều kiện xuất hiện. Chọn một kết thúc dự phòng cho trường hợp không khớp các điều kiện khác.</div>
            <SettingsCard title="Nội dung kết thúc">{form('endings', draft.endingRules?.endings || [], {}, next => patch('endingRules', { ...draft.endingRules, endings: next }), 'Các kết thúc của chương')}</SettingsCard>
            <details className="chapter-settings-advanced chapter-settings-card"><summary>Thứ tự xét kết thúc</summary><p>Game xét theo thứ tự từ trên xuống và chọn kết thúc đầu tiên phù hợp. Các kết thúc mới sẽ được thêm vào cuối danh sách.</p>{form('priorityOrder', draft.endingRules?.priorityOrder || [], {}, next => patch('endingRules', { ...draft.endingRules, priorityOrder: next }))}</details>
          </>}
          {active === 'report' && (!report ? <SettingsCard title="Chương chưa có báo cáo kết quả" hint="Thêm báo cáo để chấm kết quả và đưa ra nhận xét sau khi người học hoàn thành chương."><button type="button" className="is-primary" onClick={() => patch('endingReport', structuredClone(CHAPTER_DEFAULTS.endingReport))}>Thiết lập báo cáo</button></SettingsCard> : <>
            <SettingsCard title="Tỷ trọng đánh giá" hint="Tỷ lệ đóng góp của từng hoạt động vào kết quả cuối chương."><div className="chapter-settings-grid">{['choices', 'miniGame', 'reflection'].map(key => <label key={key} className="chapter-settings-field">{fieldLabel(key)} (%)<input type="number" min="0" max="100" step="any" aria-label={`${fieldLabel(key)} (%)`} value={report.weights?.[key] == null ? '' : Number((report.weights[key] * 100).toFixed(8))} onChange={event => {
              const weights = { ...report.weights };
              if (event.target.value === '') delete weights[key]; else weights[key] = Number(event.target.value) / 100;
              patch('endingReport', { ...report, weights });
            }} /></label>)}</div></SettingsCard>
            <SettingsCard title="Nhận xét cho người học" hint="Nội dung hiển thị trên báo cáo sau khi hoàn thành chương.">{form('endingReport', Object.fromEntries(['bands', 'achieved', 'practice', 'nextStep'].filter(key => Object.hasOwn(report, key)).map(key => [key, report[key]])), Object.fromEntries(['bands', 'achieved', 'practice', 'nextStep'].map(key => [key, CHAPTER_DEFAULTS.endingReport[key]])), next => patch('endingReport', { ...omit(report, ['bands', 'achieved', 'practice', 'nextStep']), ...next }))}</SettingsCard>
            <details className="chapter-settings-advanced chapter-settings-card"><summary>Cách tính điểm nâng cao</summary><p>Điểm tối đa, các trò chơi cần hoàn thành và tên phần thực hành.</p>{form('endingReport', omit(report, ['weights', 'bands', 'achieved', 'practice', 'nextStep']), omit(CHAPTER_DEFAULTS.endingReport, ['weights', 'bands', 'achieved', 'practice', 'nextStep']), next => patch('endingReport', { ...Object.fromEntries(['weights', 'bands', 'achieved', 'practice', 'nextStep'].filter(key => Object.hasOwn(report, key)).map(key => [key, report[key]])), ...next }))}</details>
            <button type="button" className="is-danger" onClick={() => { const next = { ...draft }; delete next.endingReport; setDraft(next); setError(''); }}>Bỏ báo cáo kết quả khỏi chương</button>
          </>)}
        </div>
      </div>
      <footer>{error && <p role="alert" className="studio-error">{error}</p>}<div className="studio-dialog-actions"><span className="studio-muted">Áp dụng vào bản soạn, rồi bấm Lưu nháp để lưu chương.</span><button type="button" onClick={onClose}>Hủy</button><button type="button" className="is-primary" onClick={apply}>Áp dụng</button></div></footer>
    </DialogContent>
  </Dialog>;
}
