import { InspectField } from './InspectField';
import './chapter-three.css';
import './inspect-theme.css';

export function InspectPaperDialog({ inspect, onClose, editor }) {
  const field = (path, value, label) => <InspectField editor={editor} path={path} value={value} label={label} />;
  const picture = (path, src, alt, className) => editor && !editor.readOnly
    ? <button type="button" className="inspect-edit-image" aria-label={`Sửa ${alt}`} onClick={() => editor.onSelect({ path, label: alt, type: 'image' })}>{src ? <img src={src} alt={alt} className={className} /> : <span>Chọn ảnh</span>}</button>
    : src ? <img src={src} alt={alt} className={className} /> : null;
  return <div className="vn-inspect-modal"><div className="vn-inspect-paper" role={editor ? 'region' : 'dialog'} aria-modal={editor ? undefined : 'true'} aria-labelledby="vn-inspect-title">
    <div className="flex items-start justify-between mb-4"><h3 id="vn-inspect-title" className="vn-inspect-title">{field(['buttonText'], inspect.buttonText, 'tiêu đề cửa sổ thông tin')}</h3>
      <button onClick={onClose} disabled={Boolean(editor && !editor.readOnly)} className="vn-inspect-close" aria-label="Đóng">×</button></div>
    {(inspect.popupImage || (editor && Object.hasOwn(inspect, 'popupImage'))) && picture(['popupImage'], inspect.popupImage, 'ảnh mở ra', 'w-full rounded-lg mb-4 max-h-96 object-contain')}
    {inspect.popupImages?.length > 0 && <div className="vn-popup-grid">{inspect.popupImages.map((image, index) => <figure key={index}>
      {picture(['popupImages', index, 'src'], image.src, image.caption || `ảnh ${index + 1}`)}
      {(image.caption || editor) && <figcaption>{field(['popupImages', index, 'caption'], image.caption, `chú thích ảnh ${index + 1}`)}</figcaption>}
      {(image.description || editor) && <p style={{ fontSize: '13px', color: '#ffffffcc', margin: '4px 0 0 0' }}>{field(['popupImages', index, 'description'], image.description, `mô tả ảnh ${index + 1}`)}</p>}
    </figure>)}</div>}
    <p className="vn-inspect-note">{field(['dataText'], inspect.dataText, 'thông tin khi mở')}</p>
    <button onClick={onClose} disabled={Boolean(editor && !editor.readOnly)} className="vn-inspect-done">Đóng</button>
  </div></div>;
}
