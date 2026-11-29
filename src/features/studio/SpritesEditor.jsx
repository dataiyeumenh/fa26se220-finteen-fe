import { useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { authoringKey } from './authoringModel';

function FaceList({ value, displayValue, onChange, onPickImage, readOnly }) {
  const [name, setName] = useState('');
  return <div className="content-form-object">{Object.entries(value).map(([key, src]) => <figure key={key} className="content-form-image"><figcaption>{key}</figcaption>{(displayValue?.[key] || src) && <img src={displayValue?.[key] || src} alt={key} />}<button type="button" disabled={readOnly} onClick={() => onPickImage(url => onChange({ ...value, [key]: url }))}><ImagePlus size={15} />Chọn ảnh nét mặt</button><button type="button" className="is-danger" disabled={readOnly} onClick={() => { const next = { ...value }; delete next[key]; onChange(next); }}><Trash2 size={14} />Bỏ nét mặt</button></figure>)}
    <form className="content-form-map" onSubmit={event => { event.preventDefault(); const key = authoringKey(name); if (!key || Object.hasOwn(value, key)) return; onChange({ ...value, [key]: '' }); setName(''); }}><label>Tên nét mặt mới<input aria-label="Tên nét mặt mới" disabled={readOnly} value={name} onChange={event => setName(event.target.value)} placeholder="Ví dụ: Suy nghĩ" /></label><button type="submit" disabled={readOnly || !name.trim()}><Plus size={15} />Thêm nét mặt</button></form>
  </div>;
}
export default function SpritesEditor({ value, displayValue, onChange, onPickImage, readOnly, scenes }) {
  const [name, setName] = useState('');
  return <section className="content-form-list" aria-label="Thư viện nhân vật">{Object.entries(value).map(([key, faces]) => <details key={key} open className="content-form-group"><summary>{key}</summary><FaceList value={faces} displayValue={displayValue?.[key]} onChange={next => onChange({ ...value, [key]: next })} onPickImage={onPickImage} readOnly={readOnly} /><button type="button" className="is-danger" disabled={readOnly || scenes.some(scene => scene.characters?.some(character => character.id === key))} onClick={() => { const next = { ...value }; delete next[key]; onChange(next); }}>Bỏ nhân vật khỏi thư viện</button></details>)}
    <form className="content-form-map" onSubmit={event => { event.preventDefault(); const key = authoringKey(name).toUpperCase(); if (!key || Object.hasOwn(value, key)) return; onChange({ ...value, [key]: {} }); setName(''); }}><label>Tên nhân vật mới<input aria-label="Tên nhân vật mới" disabled={readOnly} value={name} onChange={event => setName(event.target.value)} placeholder="Ví dụ: Cô Linh" /></label><button type="submit" disabled={readOnly || !name.trim()}><Plus size={15} />Thêm nhân vật vào thư viện</button></form>
  </section>;
}
