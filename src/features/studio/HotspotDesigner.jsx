import { useRef } from 'react';
import { normalizeHotspot } from '../../pages/Kid/Dashboard/components/game/inspectHotspot';

export default function HotspotDesigner({ value, background, onChange }) {
  const drag = useRef(null);
  const region = normalizeHotspot(value);
  return <div className="content-form-object"><p className="studio-muted">Kéo vùng màu xanh để đặt vị trí. Giữ Shift và dùng phím mũi tên để đổi kích thước; mũi tên để di chuyển.</p>
    <div className="inspect-hotspot-preview" style={{ backgroundImage: background ? `url(${JSON.stringify(background)})` : undefined }}>
      <button type="button" aria-label="Vùng bấm trên ảnh nền" style={{ left: `${region.x}%`, top: `${region.y}%`, width: `${region.width}%`, height: `${region.height}%` }}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, region }; }}
        onPointerMove={event => { if (!drag.current) return; const box = event.currentTarget.parentElement.getBoundingClientRect(); onChange(normalizeHotspot({ ...drag.current.region, x: drag.current.region.x + (event.clientX - drag.current.x) / box.width * 100, y: drag.current.region.y + (event.clientY - drag.current.y) / box.height * 100 })); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={event => { const moves = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }; const delta = moves[event.key]; if (!delta) return; event.preventDefault(); onChange(normalizeHotspot(event.shiftKey ? { ...region, width: region.width + delta[0], height: region.height + delta[1] } : { ...region, x: region.x + delta[0], y: region.y + delta[1] })); }}>Vùng bấm</button>
    </div>
  </div>;
}
