import { useRef, useState, useSyncExternalStore } from 'react';
import { Crop, Move, Trash2 } from 'lucide-react';
import { legacyInspectRegion, normalizeHotspot } from '../../pages/Kid/Dashboard/components/game/inspectHotspot';
import { editHotspot, hotspotPoint } from './hotspotEditing';
import './hotspot-designer.css';

const HANDLES = [['nw', 'góc trên trái'], ['n', 'cạnh trên'], ['ne', 'góc trên phải'], ['e', 'cạnh phải'], ['se', 'góc dưới phải'], ['s', 'cạnh dưới'], ['sw', 'góc dưới trái'], ['w', 'cạnh trái']];
const viewportSnapshot = () => `${window.innerWidth},${window.innerHeight}`;
const subscribeViewport = callback => { window.addEventListener('resize', callback); return () => window.removeEventListener('resize', callback); };
export default function HotspotDesigner({ value, background, onChange, legacyFallback = false }) {
  const drag = useRef(null);
  const [tool, setTool] = useState(value || legacyFallback ? 'move' : 'draw');
  const [original] = useState(() => value ? structuredClone(value) : null);
  const [showPrevious, setShowPrevious] = useState(true);
  const viewport = useSyncExternalStore(subscribeViewport, viewportSnapshot, () => '1280,720').split(',').map(Number);
  const [image, setImage] = useState({ src: null, ratio: 16 / 9, failed: false });
  const ready = image.src === background && !image.failed;
  const ratio = image.src === background ? image.ratio : 16 / 9;
  const fallback = legacyFallback && ready ? legacyInspectRegion(viewport[0], viewport[1], ratio) : null;
  const region = value ? normalizeHotspot(value) : fallback;
  const previous = original ? normalizeHotspot(original) : fallback;
  const changed = region && previous && ['x', 'y', 'width', 'height'].some(key => Math.abs(region[key] - previous[key]) > .01);
  const point = event => hotspotPoint(event.clientX, event.clientY, drag.current?.bounds || event.currentTarget.getBoundingClientRect());
  const cancel = () => { if (drag.current) { const original = drag.current.original; drag.current = null; onChange(original); } };
  const keyboard = (event, action = 'move') => {
    if (!region) return;
    const step = event.altKey ? 0.2 : 2;
    const direction = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!direction) return;
    event.preventDefault(); event.stopPropagation();
    onChange(editHotspot(region, { x: 0, y: 0 }, { x: direction[0], y: direction[1] }, action === 'move' && event.shiftKey ? 'se' : action));
  };
  return <section className="hotspot-designer" aria-label="Chọn vùng bấm trên ảnh nền">
    <div className="hotspot-tools" role="group" aria-label="Công cụ chọn vùng"><button type="button" aria-pressed={tool === 'draw'} disabled={!ready} onClick={() => setTool('draw')}><Crop size={16} />{region ? 'Vẽ lại vùng' : 'Khoanh vùng'}</button><button type="button" aria-pressed={tool === 'move'} disabled={!region} onClick={() => setTool('move')}><Move size={16} />Di chuyển & đổi cỡ</button><button type="button" disabled={!value} onClick={() => { onChange(undefined); setTool(legacyFallback ? 'move' : 'draw'); }}><Trash2 size={16} />Bỏ vùng đã chọn</button></div>
    {(original || legacyFallback) && <label className="hotspot-previous-toggle"><input type="checkbox" checked={showPrevious} onChange={event => setShowPrevious(event.target.checked)} />Hiện vùng trước khi chỉnh <small>Khung vàng: vùng cũ · Khung xanh: vùng đang chọn</small></label>}
    <p className="hotspot-instruction">{tool === 'draw' ? 'Kéo trên ảnh từ một góc sang góc đối diện để khoanh vùng trẻ có thể bấm.' : 'Kéo bên trong khung để di chuyển. Kéo các chấm ở góc hoặc cạnh để đổi kích thước.'}</p>
    {!background ? <p className="hotspot-empty">Cảnh chưa có ảnh nền. Hãy chọn ảnh nền cho cảnh trước khi khoanh vùng.</p> : <div className="hotspot-board">
      <div className={`hotspot-canvas inspect-hotspot-preview tool-${tool}`} style={{ aspectRatio: ratio, width: `min(100%, calc(min(60dvh, 680px) * ${ratio}))` }}
        onPointerDown={event => {
          if (!ready || event.button !== 0 || drag.current || event.isPrimary === false) return;
          const action = tool === 'draw' ? 'draw' : event.target.closest('[data-hotspot-action]')?.dataset.hotspotAction || 'draw';
          event.preventDefault();
          const start = point(event);
          drag.current = { id: event.pointerId, action, start, region, original: value, bounds: event.currentTarget.getBoundingClientRect() };
          event.currentTarget.setPointerCapture(event.pointerId);
          if (action === 'draw') onChange(editHotspot(region, start, start, action));
        }}
        onPointerMove={event => { const current = drag.current; if (current && current.id === event.pointerId) onChange(editHotspot(current.region, current.start, point(event), current.action)); }}
        onPointerUp={event => {
          const current = drag.current;
          if (!current || current.id !== event.pointerId) return;
          onChange(editHotspot(current.region, current.start, point(event), current.action));
          drag.current = null; setTool('move');
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={cancel} onLostPointerCapture={cancel}
        onKeyDown={event => { if (event.key === 'Escape' && drag.current) { event.stopPropagation(); cancel(); } }}>
        <img key={background} src={background} draggable={false} alt="Ảnh nền để chọn vùng bấm" onLoad={event => setImage({ src: background, ratio: event.currentTarget.naturalWidth / event.currentTarget.naturalHeight, failed: false })} onError={() => setImage({ src: background, ratio: 16 / 9, failed: true })} />
        {showPrevious && changed && <div className="hotspot-previous" role="img" aria-label="Vùng bấm trước khi chỉnh" style={{ left: `${previous.x}%`, top: `${previous.y}%`, width: `${previous.width}%`, height: `${previous.height}%` }}><span>Vùng trước đó</span></div>}
        {region && <div className="hotspot-selection" data-region-source={value ? 'saved' : 'default'} style={{ left: `${region.x}%`, top: `${region.y}%`, width: `${region.width}%`, height: `${region.height}%` }}>
          <button type="button" className="hotspot-move" aria-label="Vùng bấm trên ảnh nền" data-hotspot-action="move" onKeyDown={keyboard}><span>{!value && fallback ? 'Vùng mặc định đang dùng' : changed ? 'Vùng đang chọn' : 'Vùng đang được dùng'}</span></button>
          {HANDLES.map(([handle, label]) => <button key={handle} type="button" className={`hotspot-handle handle-${handle}`} data-hotspot-action={handle} aria-label={`Đổi kích thước từ ${label}`} onKeyDown={event => keyboard(event, handle)} />)}
        </div>}
        {!ready && <p className="hotspot-load-state">{image.src === background && image.failed ? 'Không tải được ảnh nền. Hãy kiểm tra hoặc đổi ảnh nền của cảnh.' : 'Đang tải ảnh nền…'}</p>}
      </div>
    </div>}
    <p className="hotspot-hint">{!value && fallback ? 'Khung xanh là vùng mặc định game đang dùng ở kích thước màn hình hiện tại. Kéo chỉnh hoặc vẽ lại rồi Áp dụng để lưu vùng riêng.' : region ? 'Vùng được lưu theo tỉ lệ ảnh nên giữ đúng vị trí khi màn hình thay đổi kích thước.' : 'Chưa đặt vùng bấm riêng. Khoanh vào đồ vật trẻ cần bấm, ví dụ phong bì hoặc tấm bảng.'}</p>
    <details className="hotspot-precision"><summary>Căn chính xác bằng số (%)</summary><div>{[['x', 'Vị trí ngang'], ['y', 'Vị trí dọc'], ['width', 'Chiều rộng'], ['height', 'Chiều cao']].map(([key, label]) => <label key={key}>{label}<input aria-label={`${label} vùng bấm (%)`} type="number" disabled={!region} step="0.1" min={key === 'width' || key === 'height' ? 2 : 0} max={100} value={region ? Number(region[key].toFixed(2)) : ''} onChange={event => { const number = Number(event.target.value); if (Number.isFinite(number)) onChange(normalizeHotspot({ ...region, [key]: number })); }} /></label>)}</div><p>Mũi tên: di chuyển 2%. Giữ Alt: chỉnh 0,2%. Giữ Shift: đổi kích thước.</p></details>
  </section>;
}
