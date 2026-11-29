import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MINI_GAME_FRAMES, miniGameKindOf, MINI_GAME_PRESENTATION } from '../../pages/Kid/Dashboard/components/game/miniGameFrames.js';
import '../../pages/Kid/Dashboard/components/game/visual-novel.css';
import { CATALOG, personalizationDisplay, labelText } from './variantOps.js';
import { visualFields, matchVisualFields, editVisualField } from './minigameVisualModel.js';
import { getAt } from './minigameOps.js';
import './minigame-visual.css';

// Isolate the real game's CSS and controls from the Studio form styles.
function GameSurface({ game, editing, onSelect, restart, onComplete }) {
  const [host, setHost] = useState(null);
  const frame = useRef(null);
  const latest = useRef({ editing, onSelect });
  useEffect(() => { latest.current = { editing, onSelect }; }, [editing, onSelect]);
  useEffect(() => {
    if (!host) return;
    const doc = host.ownerDocument;
    const syncStyles = () => {
      doc.head.querySelectorAll('[data-studio-copy]').forEach(node => node.remove());
      document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach(node => {
        const copy = node.cloneNode(true); copy.setAttribute('data-studio-copy', ''); doc.head.append(copy);
      });
    };
    syncStyles();
    const observer = new MutationObserver(syncStyles);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    const click = event => {
      if (!latest.current.editing) return;
      event.preventDefault(); event.stopImmediatePropagation();
      latest.current.onSelect(event.target);
    };
    const hover = event => {
      doc.querySelector('[data-mg-hover]')?.removeAttribute('data-mg-hover');
      if (latest.current.editing && event.target !== doc.body) event.target.setAttribute('data-mg-hover', '');
    };
    const drag = event => { if (latest.current.editing) event.preventDefault(); };
    const blockInput = event => {
      if (latest.current.editing && (event.type !== 'keydown' || ['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    };
    doc.addEventListener('click', click, true);
    doc.addEventListener('pointerdown', blockInput, true);
    doc.addEventListener('keydown', blockInput, true);
    doc.addEventListener('pointerover', hover);
    doc.addEventListener('dragstart', drag, true);
    return () => {
      observer.disconnect(); doc.removeEventListener('click', click, true);
      doc.removeEventListener('pointerdown', blockInput, true); doc.removeEventListener('keydown', blockInput, true);
      doc.removeEventListener('pointerover', hover); doc.removeEventListener('dragstart', drag, true);
    };
  }, [host]);
  const kind = miniGameKindOf(game), Frame = MINI_GAME_FRAMES[kind];
  return <><iframe ref={frame} title="Màn chơi mini-game" className="studio-mgv-frame"
    srcDoc={'<!doctype html><html><head></head><body style="margin:0"><div id="game-root"></div></body></html>'}
    onLoad={() => setHost(frame.current.contentDocument.getElementById('game-root'))} />
    {host && createPortal(<><style>{'[data-mg-hover]{outline:2px dashed #0b8563!important;outline-offset:3px;cursor:crosshair!important}body{margin:0}'}</style>
      <div className="vn-player"><div className="vn-minigame-host">
        {Frame ? <Frame key={restart} game={game} {...MINI_GAME_PRESENTATION[kind]} onComplete={onComplete} onProgress={() => {}} /> : <p>Loại mini-game này chưa được hỗ trợ.</p>}
      </div></div></>, host)}
  </>;
}

export default function MinigameVisualEditor({ draft, tokens, personalAnswers, onInterestChange, onChange, onPickImage, onTab }) {
  const [playing, setPlaying] = useState(false), [restart, setRestart] = useState(0);
  const [selected, setSelected] = useState(null), [candidates, setCandidates] = useState([]);
  const [selectedFallback, setSelectedFallback] = useState(null);
  const [query, setQuery] = useState(''), [message, setMessage] = useState('');
  const displayed = useMemo(() => personalizationDisplay(draft, tokens, personalAnswers || {}), [draft, tokens, personalAnswers]);
  const fields = useMemo(() => visualFields(displayed), [displayed]);
  const indexed = fields.find(item => item.key === selected) || selectedFallback;
  const field = indexed && { ...indexed, value: getAt(displayed, indexed.path) ?? indexed.value };
  const choose = item => { setSelected(item.key); setSelectedFallback(item); setCandidates([]); setMessage(''); };
  const selectElement = element => {
    const declared = element.closest('[data-studio-game-field]');
    if (declared) {
      const path = declared.getAttribute('data-studio-game-field').split('.');
      choose({ path, key: JSON.stringify(path), label: 'Tiêu đề màn chơi', section: 'Chữ trên màn chơi', type: 'text', value: declared.textContent });
      return;
    }
    for (let node = element, depth = 0; node && depth < 5; node = node.parentElement, depth++) {
      const matches = matchVisualFields(fields, node.tagName === 'IMG' ? node.getAttribute('src') : node.textContent, node.tagName === 'IMG');
      if (matches.length === 1) { choose(matches[0]); return; }
      if (matches.length > 1) { setCandidates(matches); setMessage('Chữ này xuất hiện ở nhiều nơi. Chọn đúng mục cần sửa:'); return; }
    }
    setMessage('Phần này do game tự hiển thị. Chọn nội dung bên dưới để sửa, hoặc mở Con số và ảnh / Câu hỏi & luật chơi.');
  };
  const edit = value => onChange(editVisualField(draft, field.path, value, personalAnswers));
  const changeInterest = value => {
    setSelected(null); setSelectedFallback(null); setCandidates([]); setQuery(''); setMessage(''); setPlaying(false);
    onInterestChange(value);
  };
  return <div className="studio-mgv">
    <div className="studio-mgv-toolbar">
      <button type="button" aria-pressed={!playing} onClick={() => setPlaying(false)}>Chọn chữ / ảnh để sửa</button>
      <button type="button" aria-pressed={playing} onClick={() => { setPlaying(true); setMessage(''); }}>Thử thao tác</button>
      <button type="button" onClick={() => { setRestart(value => value + 1); setMessage(''); }}>Chơi lại</button>
      <label className="studio-mgv-scope">Đang chỉnh cho<select aria-label="Sở thích đang chỉnh" value={personalAnswers?.interest || ''} onChange={event => changeInterest(event.target.value)}>
        <option value="">Bản gốc · dùng chung</option>
        {CATALOG.interest.map(value => <option key={value} value={value}>{labelText(`interest:${value}`).replace(/^.*?:\s*/, '')}</option>)}
      </select></label>
    </div>
    <div className="studio-mgv-layout">
      <div className="studio-mgv-preview"><GameSurface key={JSON.stringify(personalAnswers) || 'base'} game={displayed} editing={!playing} onSelect={selectElement} restart={restart}
        onComplete={() => setMessage('Đã kết thúc lượt thử. Bấm Chơi lại để thử tiếp. Kết quả không được ghi vào tài khoản trẻ.')} /></div>
      <aside className="studio-mgv-editor" aria-label="Sửa nội dung mini-game">
        <h3>{playing ? 'Thử như khi trẻ chơi' : 'Bấm vào chữ hoặc ảnh trên màn chơi'}</h3>
        <p>{playing ? 'Thao tác trực tiếp trong khung chơi. Chuyển sang Chọn chữ / ảnh để sửa ở màn hiện tại.' : 'Nội dung thay đổi sẽ hiện ngay trong khung bên cạnh.'}</p>
        <p>{personalAnswers ? `Đang sửa riêng cho ${labelText(`interest:${personalAnswers.interest}`).replace(/^.*?:\s*/, '')}. Chỗ chưa sửa dùng bản gốc. Đáp án và luật chơi dùng chung.` : 'Đang sửa bản gốc. Các sở thích chưa có nội dung riêng sẽ dùng thay đổi này.'}</p>
        {message && <p role="status">{message}</p>}
        {candidates.map(item => <button type="button" key={item.key} onClick={() => choose(item)}>{item.section} · {item.label} ({item.path.join(' / ')})</button>)}
        {field && <div className="studio-mgv-selected"><small>{field.section}</small>
          {field.type === 'text' ? <label>{field.label}<textarea aria-label="Nội dung đang chọn" rows={5} value={field.value} onChange={event => edit(event.target.value)} /></label>
            : <div><p>{field.label}</p><img src={field.value || undefined} alt="Ảnh đang chọn" /><button type="button" onClick={() => onPickImage(edit)}>Chọn ảnh khác</button></div>}
        </div>}
        <label>Tìm chữ hoặc ảnh<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Tên thẻ, tiêu đề, hướng dẫn…" /></label>
        <div className="studio-mgv-fields">{fields.filter(item => `${item.label} ${item.value} ${item.section}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi'))).map(item =>
          <button type="button" aria-pressed={item.key === selected} key={item.key} onClick={() => choose(item)}><small>{item.section} · {item.label}</small><span>{item.type === 'image' ? 'Chọn ảnh' : item.value}</span></button>)}</div>
        <button type="button" onClick={() => onTab('answers')}>Chỉnh đáp án</button>
        <button type="button" onClick={() => onTab('settings')}>Con số và ảnh</button>
        <button type="button" onClick={() => onTab('structure')}>Câu hỏi & luật chơi</button>
      </aside>
    </div>
  </div>;
}
