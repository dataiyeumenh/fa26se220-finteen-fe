import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ImagePlus,
  Crop,
  FileSearch,
  Layers3,
  Lock,
  Mic,
  AudioLines,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
  UserPlus,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { STATUS_LABEL } from "./studioClient";
import { Tag } from "./ui";
import SchemaFields from "./SchemaFields";
import ChoiceConditions from "./ChoiceConditions";
import StoryMap from "./StoryMap";
import SceneTimeline from "./SceneTimeline";
import ConditionalFlow from "./ConditionalFlow";
import { ChoicePanel, InspectPanel } from "./ScenePanels";
import { CharacterPersonalization, PersonalizationControls } from "./PersonalizationPanel";
import { backgroundAppearanceDefinition, CATALOG, labelText, patchChoiceText, patchInspect, personalizedScenePatch, previewPersonalization, VOICES } from './variantOps.js';
import { defaultSceneVoice, sceneReadText, sceneVoicePlayback, uploadedVoiceKey } from './sceneVoice.js';
import TargetButton from './SceneTargetButton';
import {
  TYPE_LABEL,
  branchSummary,
  isLinear,
  nextKeyOf,
  sceneLabel,
  typeOf,
} from "./storyOps";
import "./editor-canvas.css";
import { authoringId, INSPECT_DEFAULTS } from './authoringModel';

function Thumbnail({ scene }) {
  return (
    <span
      className="scene-thumbnail-art"
      style={{
        backgroundImage: scene.background
          ? `url(${JSON.stringify(scene.background)})`
          : undefined,
      }}
    >
      {!scene.background && <Layers3 size={24} aria-hidden="true" />}
      <span className="scene-thumbnail-characters">
        {scene.characters
          ?.filter((character) => character.src)
          .map((character, index) => (
            <img key={index} src={character.src} alt="" />
          ))}
      </span>
    </span>
  );
}

/** Giọng đọc của một câu thoại: cách đọc (spokenText), nghe giọng đã có, tắt giọng. BE tự gắn / gỡ giọng khi lưu nháp. */
const VOICE_STATE = {
  MISSING: "Lời thoại mới — cần bấm Sinh giọng",
  PENDING: "Đang sinh giọng…",
  FAILED: "Sinh giọng lỗi",
};

function VoicePreview({ scene, status }) {
  if (scene.voice === 'off') return <small>Câu này không đọc</small>;
  if (status?.voiceUrl) return <audio key={status.voiceUrl} controls preload="none" src={status.voiceUrl} aria-label="Nghe giọng đọc" />;
  return <small className={`scene-voice-state scene-voice-${(status?.status || 'none').toLowerCase()}`}>
    {status?.status === 'READY' ? 'Đã sinh giọng nhưng chưa xác định được tệp nghe của bản này.'
      : VOICE_STATE[status?.status] ? VOICE_STATE[status.status] + (status.error ? `: ${status.error}` : '')
      : 'Lưu nháp rồi bấm Sinh giọng để nghe nội dung này.'}
  </small>;
}

function VoiceFields({ scene, update, status, defaultVoice, write, busy, showProfile, onUpload, recordingDisabled, recordingScopeLabel, hasOwnRecording = true }) {
  const inputRef = useRef(null);
  const uploaded = Boolean(uploadedVoiceKey(scene.voice));
  const canRecord = Boolean(scene.speakerId && sceneReadText(scene).trim());
  const selectedVoice = (scene.voice !== 'off' && scene.voice) || defaultVoice || '';
  return (
    <div className="scene-voice-fields">
      <label>
        Cách đọc cho giọng <small>để trống thì đọc đúng lời thoại</small>
        <input
          aria-label="Cách đọc cho giọng"
          readOnly={!write || busy}
          value={scene.spokenText || ""}
          onChange={(event) =>
            update({ spokenText: event.target.value || undefined })
          }
          placeholder="Ví dụ: năm trăm nghìn đồng"
        />
        <small>Đổi lời thoại sẽ đặt lại cách đọc theo câu mới. Chỉnh cách đọc riêng sau khi sửa lời thoại.</small>
      </label>
      <div className="scene-voice-row">
        <VoicePreview scene={scene} status={status} />
        <label className="scene-voice-off">
          <input type="checkbox" disabled={!write || busy} checked={scene.voice === 'off'} onChange={event => update({ voice: event.target.checked ? 'off' : undefined })} /> Tắt giọng câu này
        </label>
      </div>
      {status?.status === 'READY' && <small>Nguồn: {status.source === 'UPLOAD' ? 'Bản thu tải lên' : 'Giọng máy'}</small>}
      {status?.source === 'UPLOAD' && status.textChanged && <small role="status">Lời thoại đã đổi so với bản thu. Nghe lại hoặc tải bản thu mới trước khi lưu.</small>}
      {write && onUpload && canRecord && <div className="scene-voice-row">
        <input ref={inputRef} type="file" accept=".mp3,audio/mpeg,audio/mp3" aria-label="Chọn bản thu MP3 cho câu thoại" hidden disabled={busy || recordingDisabled} onChange={event => {
          const files = [...event.target.files];
          event.target.value = '';
          if (files.length) onUpload(files, scene.id);
        }} />
        <button type="button" className="sp-btn" disabled={busy || recordingDisabled} title={recordingDisabled ? 'Lưu nháp trước khi tải bản thu' : 'MP3, tối đa 5 MB'} onClick={() => inputRef.current?.click()}><Upload size={16} />{uploaded && hasOwnRecording ? 'Thay bản thu' : 'Tải bản thu'}</button>
        {uploaded && hasOwnRecording && <button type="button" className="sp-btn" disabled={busy} onClick={() => update({ voice: undefined })}>{showProfile ? 'Dùng giọng bản gốc' : 'Dùng lại giọng máy'}</button>}
        <small>MP3 tối đa 5 MB. Tải xong, bấm Lưu nháp để dùng bản thu.</small>
        {recordingScopeLabel && <small>Bản thu riêng áp dụng cho {recordingScopeLabel.toLocaleLowerCase('vi')}.</small>}
      </div>}
      {showProfile && <label>Giọng đọc
        <select aria-label="Chọn giọng đọc" disabled={!write || busy || scene.voice === 'off'} value={selectedVoice} onChange={event => update({ voice: event.target.value })}>
          {!selectedVoice && <option value="" disabled>Chưa xác định giọng đọc</option>}
          {uploaded && <option value={scene.voice}>Bản thu tải lên</option>}
          {VOICES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>}
    </div>
  );
}

const POSITIONS = [
  ["left", "Trái"],
  ["center", "Giữa"],
  ["right", "Phải"],
];

/** Khung cảnh sửa trực tiếp: bấm vào chữ để gõ, bấm nhân vật để đổi vị trí / nét mặt. Không hiện mã cảnh. */
function SceneStage({
  scene,
  scenes,
  sprites,
  write,
  update,
  onBackground,
  onResetBackground,
  onAddCharacter,
  onOpenLock,
  personalized = false,
  onCharacterChange,
  onCharacterRemove,
  onOptionText,
  onInspectChange,
  onOpenInspect,
  onOpenMinigame,
  onPickHotspot,
  onSpeakerRoleChange,
  baseScene = scene,
}) {
  const [picked, setPicked] = useState(null);
  const type = typeOf(scene);
  const speakers = [
    ...new Map(
      scenes
        .filter((item) => item.speaker)
        .map((item) => [item.speaker, item.speakerId]),
    ).entries(),
  ];
  const character = picked != null ? scene.characters?.[picked] : null;
  const setCharacter = (patch) =>
    onCharacterChange ? onCharacterChange(picked, patch) : update({
      characters: scene.characters.map((item, index) =>
        index === picked ? { ...item, ...patch } : item,
      ),
    });
  const textKey = type === "reflection" || (type === 'choice' && typeof scene.prompt === 'string') ? "prompt" : "text";
  return (
    <div
      className="stage-frame"
      style={{
        backgroundImage: scene.background
          ? `url(${JSON.stringify(scene.background)})`
          : undefined,
      }}
    >
      {!scene.background && type !== "conditional" && (
        <span className="stage-empty">Chưa có ảnh nền</span>
      )}
      {(scene.characters || []).map(
        (item, index) =>
          item.src &&
          (write ? (
            <button
              type="button"
              key={index}
              className={`stage-character pos-${String(item.position || "center").toLowerCase()}${picked === index ? " is-picked" : ""}`}
              aria-label={`Nhân vật ${item.id || index + 1}: đổi vị trí hoặc nét mặt`}
              onClick={() => setPicked(picked === index ? null : index)}
            >
              <img src={item.src} alt="" />
            </button>
          ) : (
            <img
              key={index}
              src={item.src}
              alt=""
              className={`stage-character pos-${String(item.position || "center").toLowerCase()}`}
            />
          )),
      )}
      {write && type !== "conditional" && (
        <div className="stage-tools">
          <button type="button" onClick={onBackground}>
            <ImagePlus size={16} />
            Đổi ảnh nền
          </button>
          {onPickHotspot && <button type="button" onClick={onPickHotspot} aria-label="Chọn vùng bấm ngay trên ảnh nền"><Crop size={16} />Vùng bấm</button>}
          {onResetBackground && <button type="button" title="Dùng ảnh nền dự phòng / bản gốc" onClick={onResetBackground}><Undo2 size={16} /> Dùng ảnh nền dự phòng / bản gốc</button>}
          <button type="button" onClick={onAddCharacter}>
            <UserPlus size={16} />
            Thêm nhân vật
          </button>
        </div>
      )}
      {character && (
        <div
          className="stage-popover"
          role="dialog"
          aria-label="Nhân vật trên cảnh"
        >
          <div className="stage-popover-head">
            <b>{character.id}</b>
            <button
              type="button"
              className="stage-icon"
              aria-label="Đóng"
              onClick={() => setPicked(null)}
            >
              <X size={16} />
            </button>
          </div>
          <div className="stage-segment" role="group" aria-label="Vị trí">
            {POSITIONS.map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={
                  String(character.position).toLowerCase() === value
                }
                onClick={() => setCharacter({ position: value })}
              >
                {label}
              </button>
            ))}
          </div>
          {!!Object.keys(sprites?.[character.id] || {}).length && (
            <div className="stage-faces">
              {Object.entries(sprites[character.id]).map(([name, src]) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={src === character.src}
                  aria-label={`Nét mặt ${name}`}
                  onClick={() =>
                    setCharacter({
                      src,
                      expression: name.replace(/\.\w+$/, ""),
                    })
                  }
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="stage-remove"
            onClick={() => {
              onCharacterRemove ? onCharacterRemove(picked) : update({
                characters: baseScene.characters.filter(
                  (_, index) => index !== picked,
                ),
              });
              setPicked(null);
            }}
          >
            <Trash2 size={15} />
            Bỏ khỏi cảnh
          </button>
        </div>
      )}
      {type === "minigame" ? (
        <div className="stage-card">
          <b>{scene.game?.title || "Mini-game"}</b>
          <span>Trẻ chơi mini-game ở đây</span>
          {write && <button type="button" onClick={onOpenMinigame}>Sửa trên giao diện game</button>}
        </div>
      ) : type === "conditional" ? (
        <div className="stage-card">
          <b>Rẽ nhánh tự động</b>
          <span>
            Trẻ không thấy cảnh này. Game tự chọn đường theo điều kiện.
          </span>
        </div>
      ) : (
        <div className="stage-dialogue">
          {type === 'choice' && typeof scene.prompt === 'string' && (write ? <textarea className="stage-context" aria-label="Lời dẫn của câu hỏi" rows={1} value={scene.text || ''} onChange={event => update({ text: event.target.value })} placeholder="Lời dẫn trước câu hỏi (có thể để trống)" /> : scene.text && <p className="stage-context">{scene.text}</p>)}
          {type !== "ending" &&
            (write ? (
              <select
                className="stage-speaker"
                aria-label={personalized ? 'Vai trò người nói (dùng chung)' : 'Người nói'}
                value={scene.speaker || ""}
                onChange={(event) => {
                  const pair = speakers.find(
                    ([name]) => name === event.target.value,
                  );
                  (onSpeakerRoleChange || update)({
                    speaker: event.target.value || undefined,
                    speakerId: pair?.[1] || undefined,
                  });
                }}
              >
                <option value="">Người dẫn chuyện</option>
                {speakers.map(([name]) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            ) : (
              scene.speaker && <b className="stage-speaker">{scene.speaker}</b>
            ))}
          {write ? (
            <textarea
              className="stage-text"
              aria-label={type === "choice" ? "Câu hỏi" : "Lời thoại"}
              value={scene[textKey] || ""}
              placeholder={type === "choice" ? "Gõ câu hỏi…" : "Gõ lời thoại…"}
              onChange={(event) => update({ [textKey]: event.target.value })}
            />
          ) : (
            <p className="stage-text">
              {scene[textKey] || scene.inspect?.dataText}
            </p>
          )}
          {scene.inspect && (
            onOpenInspect ? <button type="button" className="stage-inspect-open" aria-label={`Mở và sửa: ${scene.inspect.buttonText || 'Thông tin'}`} onClick={onOpenInspect} title="Mở đúng giao diện game để sửa nội dung"><FileSearch size={20} /><span>{scene.inspect.buttonText || 'Bấm để xem'}</span><span aria-hidden="true">↗</span></button> : <div className="stage-option">
              <span className="stage-option-mark">Nút</span>
              {write ? (
                <input
                  aria-label="Chữ trên nút bấm để xem"
                  value={scene.inspect.buttonText || ""}
                  onChange={(event) =>
                    onInspectChange ? onInspectChange({ buttonText: event.target.value }) : update({
                      inspect: {
                        ...baseScene.inspect,
                        buttonText: event.target.value,
                      },
                    })
                  }
                />
              ) : (
                <span>{scene.inspect.buttonText}</span>
              )}
            </div>
          )}
          {type === "choice" &&
            (scene.options || []).map((option, index) => (
              <div className="stage-option" key={option.id || index}>
                <span className="stage-option-mark">{index + 1}</span>
                {write ? (
                  <input
                    aria-label={`Chữ lựa chọn ${index + 1}`}
                    value={option.text ?? option.label ?? ""}
                    placeholder="Gõ chữ của lựa chọn"
                    onChange={(event) =>
                      onOptionText ? onOptionText(index, event.target.value) : update({
                        options: baseScene.options.map((value, k) =>
                          k === index
                            ? {
                                ...value,
                                text: event.target.value,
                                ...(value.label !== undefined
                                  ? { label: event.target.value }
                                  : {}),
                              }
                            : value,
                        ),
                      })
                    }
                  />
                ) : (
                  <span>{option.text || option.label}</span>
                )}
                {option.condition && (
                  <button
                    type="button"
                    className="stage-icon"
                    aria-label={`Lựa chọn ${index + 1} đang khoá`}
                    onClick={() => onOpenLock(index)}
                  >
                    <Lock size={14} />
                  </button>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

export default function EditorCanvas(props) {
  const {
    code,
    content,
    meta,
    scenes,
    scene,
    idx,
    setIdx,
    write,
    busy,
    dirty,
    json,
    setJson,
    toggleJson,
    save,
    update,
    schemaQuery,
    warnings = [],
    refreshError = "",
    conditionDrafts = {},
    editCondition,
    onSuggestVoice,
    onRenderVoice,
    onUploadRecordings,
    recordingDisabled,
    voice,
    history,
    notice,
    issues,
    onAdd,
    onReorder,
    onDuplicate,
    onDelete,
    onPickBackground,
    onAddCharacter,
    onPlay,
    openDialog,
    onBranch,
    onLaneEnd,
    onPickImage,
    onCharacterAppearance,
    onBackgroundAppearance,
    onChapterSettings,
    onSceneSettings,
  } = props;
  const trackRef = useRef(null);
  const [panel, setPanel] = useState(true);
  const [view, setView] = useState("frame"); // khung hình | bản đồ truyện
  const [personalizing, setPersonalizing] = useState(false);
  const [expandedWarnings, setExpandedWarnings] = useState(null);
  const [answers, setAnswers] = useState({ gender: 'MALE', age: '8_10', interest: 'SPORT' });
  const [personalTab, setPersonalTab] = useState('dialogue');
  const preview = useMemo(() => previewPersonalization(content, personalizing ? answers : {}), [content, answers, personalizing]);
  const previewScene = preview.scenes[idx];
  const updateCurrent = patch => update(personalizing ? personalizedScenePatch(scene, answers, patch) : patch);
  const updateInspect = patch => update({ inspect: patchInspect(scene.inspect, patch, personalizing ? answers : null) });
  const inspectScope = personalizing ? Object.entries(answers).map(([dim, value]) => labelText(`${dim}:${value}`)).join(' · ') : undefined;
  const configureInspect = () => openDialog({ kind: 'content', title: 'Soạn nội dung mở khi bấm', value: scene.inspect, defaults: INSPECT_DEFAULTS, answers: personalizing ? { ...answers } : undefined, scopeLabel: inspectScope, background: previewScene.background, scenes: preview.scenes, apply: (inspect, scenePatch) => update({ ...scenePatch, inspect }) });
  const configureHotspot = () => openDialog({ kind: 'hotspot', background: previewScene.background, buttonText: previewScene.inspect?.buttonText, scopeLabel: inspectScope, scenes: preview.scenes });
  const updateOptionText = (index, text) => update({ options: scene.options.map((option, i) => i === index ? patchChoiceText(option, text, personalizing ? answers.interest : null) : option) });
  const playback = sceneVoicePlayback(previewScene, voice?.items, scenes);
  const defaultVoice = defaultSceneVoice(previewScene, voice?.items, scenes) || (playback.source !== 'UPLOAD' ? playback.profile : undefined);
  const voiceDimension = Object.entries(scene?.variants || {}).find(([, variant]) => Object.hasOwn(variant, 'voice'))?.[0].split(':')[0] || 'gender';
  const voiceLabel = `${voiceDimension}:${answers[voiceDimension]}`;
  const voiceSection = (typeof previewScene?.text === 'string' || typeof previewScene?.prompt === 'string') && (
    <section className="inspector-group scene-current-voice" aria-labelledby="group-voice">
      <h3 id="group-voice">Giọng đọc</h3>
      <VoiceFields scene={previewScene} update={updateCurrent} status={playback} defaultVoice={defaultVoice} write={write} busy={busy} showProfile={personalizing} onUpload={onUploadRecordings ? (files, sceneId) => onUploadRecordings(files, sceneId, personalizing ? { ...answers } : null) : undefined} recordingDisabled={recordingDisabled} recordingScopeLabel={personalizing ? labelText(voiceLabel) : undefined} hasOwnRecording={!personalizing || Boolean(uploadedVoiceKey(scene?.variants?.[voiceLabel]?.voice))} />
      {dirty && <small>Lưu nháp để lưu bản thu đã gắn và trước khi sinh giọng hoặc tải thêm bản thu.</small>}
    </section>
  );
  const visualMode = json === null;
  const schema = schemaQuery.data;
  const stats = schema?.stats || [];
  const statLabels = Object.fromEntries(
    stats.map((stat) => [stat.key, stat.label]),
  );
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onWheel = (event) => {
      // Keep browser zoom and native horizontal trackpad gestures intact.
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
        return;
      const scale =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? track.clientWidth
            : 1;
      const next = Math.max(
        0,
        Math.min(
          track.scrollWidth - track.clientWidth,
          track.scrollLeft + event.deltaY * scale,
        ),
      );
      if (next === track.scrollLeft) return;
      if (event.cancelable) event.preventDefault();
      track.scrollLeft = next;
    };
    track.addEventListener("wheel", onWheel, { passive: false });
    return () => track.removeEventListener("wheel", onWheel);
  }, [visualMode]);
  useEffect(() => {
    const track = trackRef.current;
    const selected = track?.querySelector('[aria-pressed="true"]');
    if (!selected) return;
    const bounds = track.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.left < bounds.left)
      track.scrollLeft -= bounds.left - item.left + 18;
    else if (item.right > bounds.right)
      track.scrollLeft += item.right - bounds.right + 18;
  }, [idx, scenes.length, json]);
  const type = typeOf(scene);
  const issueScenes = new Set(issues.map((issue) => issue.index));
  const setOption = (index, patch) =>
    update({
      options: scene.options.map((value, k) =>
        k === index ? { ...value, ...patch } : value,
      ),
    });
  const pickTarget = (label, current, apply) =>
    openDialog({ kind: "target", title: label, currentId: current, apply });
  const openWarning = warning => {
    if (!warning.sceneId) return;
    const index = scenes.findIndex(item => item.id === warning.sceneId);
    if (index < 0) return;
    setIdx(index); setView('frame'); setPanel(true);
    const labels = warning.scopes[0] || [];
    if (labels.length) {
      setPersonalizing(true);
      const choices = labels.map(label => label.split(':')).filter(([dim, value]) => CATALOG[dim]?.includes(value));
      setAnswers(previous => ({ ...previous, ...Object.fromEntries(choices) }));
    } else setPersonalizing(false);
    setPersonalTab(warning.path.startsWith('game') ? 'minigame' : 'dialogue');
    requestAnimationFrame(() => {
      const selector = warning.path.startsWith('inspect')
        ? warning.field === 'buttonText' ? '[aria-label="Chữ trên nút bấm để xem"], [aria-label="Tên nút mở thông tin"]' : warning.field === 'popupImage' ? '.inspect-image button' : '[aria-label="Nội dung khi bấm xem"]'
        : warning.field === 'spokenText' ? '[aria-label="Cách đọc cho giọng"]' : 'textarea.stage-text';
      const target = document.querySelector(selector);
      target?.focus();
    });
  };
  return (
    <section className="scene-editor" aria-label="Trình biên tập chương">
      <header className="scene-editor-toolbar">
        <div className="scene-editor-document">
          <h1>{content.title || code}</h1>
          <p>
            <Tag tone={meta?.status}>
              {STATUS_LABEL[meta?.status] || meta?.status}
            </Tag>
            <span>Bản nháp số {meta?.revision ?? 0}</span>
            <span className={`scene-save-state${dirty ? " dirty" : ""}`}>
              {dirty ? "Có thay đổi chưa lưu" : "Đã lưu"}
            </span>
          </p>
        </div>
        <div className="scene-editor-primary-actions">
          {write && visualMode && (
            <div className="scene-editor-history" role="group" aria-label="Lịch sử chỉnh sửa">
              <button
                type="button"
                className="scene-icon-button"
                disabled={busy || !history.canUndo}
                onClick={history.undo}
                aria-label="Hoàn tác"
                title="Hoàn tác (Ctrl+Z)"
              >
                <Undo2 size={18} />
              </button>
              <button
                type="button"
                className="scene-icon-button"
                disabled={busy || !history.canRedo}
                onClick={history.redo}
                aria-label="Làm lại"
                title="Làm lại (Ctrl+Y)"
              >
                <Redo2 size={18} />
              </button>
            </div>
          )}
          {write && (
            <button type="button" className="scene-primary" disabled={busy} onClick={save}>
              <Save size={16} />{busy ? 'Đang xử lý…' : 'Lưu nháp'}
            </button>
          )}
        </div>
      </header>
      <div className="scene-editor-tools" aria-label="Công cụ soạn chương">
        {scene && <div className="scene-editor-tool-group" role="group" aria-label="Chơi thử">
          <span className="scene-editor-tool-label">Chơi thử</span>
          <div className="scene-editor-tool-buttons">
          {scene && (
            <button type="button" disabled={busy} onClick={() => onPlay(personalizing ? answers : null, true)}>
              <Play size={16} />
              Chơi thử từ đầu
            </button>
          )}
          {scene && (
            <button type="button" disabled={busy} title="Bắt đầu ở cảnh đang chọn với trạng thái mới. Chơi từ đầu để kiểm tra đầy đủ các lựa chọn trước đó." onClick={() => onPlay(personalizing ? answers : null)}>
              <Play size={16} />
              Chơi thử từ cảnh này
            </button>
          )}
          </div>
        </div>}
        {write && (onSuggestVoice || onRenderVoice || onUploadRecordings) && <div className="scene-editor-tool-group" role="group" aria-label="Giọng đọc">
          <span className="scene-editor-tool-label">Giọng đọc</span>
          <div className="scene-editor-tool-buttons">
          {write && onSuggestVoice && <button type="button" className="scene-quiet" disabled={busy || dirty}
            title={dirty ? 'Lưu nháp trước để AI đọc bản mới nhất' : 'AI đề xuất cách đọc cho câu có số, ký hiệu, chữ viết tắt'} onClick={onSuggestVoice}>
            <Mic size={16} />Gợi ý cách đọc (AI)
          </button>}
          {write && onRenderVoice && (
            <button
              type="button"
              className="scene-quiet"
              disabled={busy || dirty || !voice}
              title={
                dirty
                  ? "Lưu nháp trước"
                  : voice?.pending
                    ? `Đang sinh ${voice.pending} câu trên máy sinh`
                    : "Chỉ câu mới / đã sửa được sinh; câu trùng dùng lại giọng cũ"
              }
              onClick={onRenderVoice}
            >
              <AudioLines size={16} />
              {voice?.pending
                ? `Đang sinh ${voice.pending} câu…`
                : 'Sinh giọng đọc'}
            </button>
          )}
          </div>
        </div>}
        <div className="scene-editor-tool-group" role="group" aria-label="Nâng cao">
          <span className="scene-editor-tool-label">Nâng cao</span>
          <div className="scene-editor-tool-buttons">
          {write && <button type="button" disabled={busy || json !== null} onClick={onChapterSettings}>Thiết lập chương</button>}
          <button
            type="button"
            className="scene-quiet"
            disabled={busy}
            onClick={toggleJson}
          >
            <Code2 size={16} />
            {json === null ? "JSON" : "Theo cảnh / Chơi thử"}
          </button>
          </div>
        </div>
      </div>
      {meta?.status === "SUBMITTED" && (
        <p className="scene-editor-notice">
          Nháp đang chờ duyệt. Người biên tập cần rút nháp trước khi chỉnh sửa.
        </p>
      )}
      {(meta?.changeNote || meta?.reviewNote) && (
        <div className="scene-editor-notice" role="note">
          {meta.changeNote && <p><strong>Ghi chú thay đổi:</strong> {meta.changeNote}</p>}
          {meta.reviewNote && <p><strong>Phản hồi của người duyệt:</strong> {meta.reviewNote}</p>}
        </div>
      )}
      {meta?.status === "RELEASED" && write && (
        <p className="scene-editor-notice">
          Lưu thay đổi sẽ tạo bản nháp số {meta.revision + 1}. Bản trẻ đang chơi
          giữ nguyên tới khi phát hành bản mới.
        </p>
      )}
      {!write && (
        <p className="scene-editor-notice">
          Chỉ xem: bạn chọn cảnh và chơi thử được, không sửa được.
        </p>
      )}
      {notice && (
        <div className="scene-undo-bar" role="status">
          <span>{notice.text}</span>
          {notice.undo && (
            <button type="button" disabled={busy || !history.canUndo} onClick={history.undo}>
              <Undo2 size={15} />
              Hoàn tác
            </button>
          )}
        </div>
      )}
      {!!warnings.length && (
        <details className="scene-draft-warnings" open={expandedWarnings === warnings} onToggle={event => setExpandedWarnings(event.currentTarget.open ? warnings : null)}>
          <summary>
            <span className="draft-warning-icon"><AlertTriangle size={19} aria-hidden="true" /></span>
            <span className="draft-warning-summary-copy"><strong>Cảnh báo cần kiểm tra ({warnings.length})</strong><small>Đã lưu bản nháp · Kiểm tra các mục này trước khi gửi duyệt.</small></span>
            <span className="draft-warning-when-closed">Xem chi tiết</span><span className="draft-warning-when-open">Thu gọn</span>
            <ChevronRight className="draft-warning-chevron" size={18} aria-hidden="true" />
          </summary>
          <ul className="draft-warning-list">
            {warnings.map((warning, index) => {
              const currentIndex = warning.sceneId ? scenes.findIndex(item => item.id === warning.sceneId) : -1;
              return <li key={index} className="draft-warning-card">
                <div className="draft-warning-heading">
                  <div className="draft-warning-location"><span>{warning.fieldName}</span><strong>{warning.sceneIndex == null ? 'Nội dung chương' : `Cảnh ${(currentIndex >= 0 ? currentIndex : warning.sceneIndex) + 1}${warning.sceneTitle ? ` — ${warning.sceneTitle}` : ''}`}</strong></div>
                  {currentIndex >= 0 && <button type="button" className="draft-warning-edit" disabled={busy} onClick={() => openWarning(warning)}>Mở cảnh {currentIndex + 1} để sửa<ChevronRight size={16} aria-hidden="true" /></button>}
                </div>
                {warning.scopeText && <div className="draft-warning-scope">{warning.scopeText.split('; ').map(scope => <span key={scope}>{scope}</span>)}</div>}
                <p>{warning.description}</p>
                <p className="draft-warning-action"><b>Cách sửa:</b> {warning.action}</p>
                {warning.sourceText && <details className="draft-warning-reference"><summary><ChevronRight className="draft-warning-chevron" size={16} aria-hidden="true" />Xem nội dung gốc để đối chiếu<span className="draft-warning-when-closed">Mở</span><span className="draft-warning-when-open">Thu gọn</span></summary><p>{warning.sourceText}</p></details>}
                <details className="draft-warning-technical"><summary><ChevronRight className="draft-warning-chevron" size={16} aria-hidden="true" />Chi tiết dành cho kỹ thuật<span className="draft-warning-when-closed">Mở</span><span className="draft-warning-when-open">Thu gọn</span></summary><ul>{warning.rawMessages.map((raw, i) => <li key={i}>{raw}</li>)}</ul></details>
              </li>;
            })}
          </ul>
        </details>
      )}
      {refreshError && (
        <p role="alert" className="scene-editor-notice">
          Đã lưu nhưng chưa tải lại được thông tin nháp: {refreshError}
        </p>
      )}
      {visualMode && !!issues.length && (
        <details className="scene-issues">
          <summary>
            <AlertTriangle size={16} aria-hidden="true" />
            Cần sửa trước khi gửi duyệt ({issues.length}){" "}
            <small>Lưu nháp vẫn được.</small>
          </summary>
          <ul>
            {issues.slice(0, 40).map((issue, index) => (
              <li key={index}>
                <span>{issue.text}</span>
                <button type="button" onClick={() => setIdx(issue.index)}>
                  Tới chỗ sửa
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {json !== null ? (
        <div className="scene-json-editor">
          <div>
            <Code2 size={16} /> Nội dung JSON{" "}
            <small>Toàn bộ cấu trúc chương</small>
          </div>
          <textarea
            aria-label="JSON nội dung chương"
            readOnly={!write || busy}
            value={json}
            onChange={(event) => setJson(event.target.value)}
            spellCheck={false}
          />
        </div>
      ) : (
        <>
        <PersonalizationControls active={personalizing} onActive={value => { setPersonalizing(value); setPanel(true); setView('frame'); }} answers={answers} onAnswers={setAnswers} />
        <div
          className={`scene-editor-body${panel && view === "frame" ? "" : " is-wide"}`}
        >
          <div
            className={`scene-editor-workbench${view === "map" ? " is-map" : ""}${view === "frame" && (type === "choice" || scene?.inspect) ? " has-panel" : ""}`}
          >
            <div className="stage-well">
              <div className="scene-editor-canvas-heading">
                <div
                  className="scene-view-switch"
                  role="group"
                  aria-label="Cách xem"
                >
                  <button
                    type="button"
                    aria-pressed={view === "frame"}
                    onClick={() => setView("frame")}
                  >
                    Khung hình
                  </button>
                  <button
                    type="button"
                    aria-pressed={view === "map"}
                    onClick={() => setView("map")}
                  >
                    Bản đồ truyện
                  </button>
                </div>
                {view === "frame" && (
                  <div className="scene-nav">
                    <button
                      type="button"
                      aria-label="Cảnh trước"
                      disabled={idx === 0 || !scenes.length}
                      onClick={() => setIdx(idx - 1)}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span>
                      Cảnh {scenes.length ? idx + 1 : 0} / {scenes.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Cảnh sau"
                      disabled={idx >= scenes.length - 1}
                      onClick={() => setIdx(idx + 1)}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
                {view === "frame" && (
                  <button
                    type="button"
                    className="scene-panel-toggle"
                    onClick={() => setPanel(!panel)}
                    aria-expanded={panel}
                  >
                    {panel ? (
                      <PanelRightClose size={17} />
                    ) : (
                      <PanelRightOpen size={17} />
                    )}
                    {panel ? "Thu gọn bảng bên" : "Mở bảng bên"}
                  </button>
                )}
              </div>
              {view === "map" ? (
                <StoryMap
                  scenes={scenes}
                  currentIndex={idx}
                  write={write && !busy}
                  onOpen={(index) => {
                    setIdx(index);
                    setView("frame");
                  }}
                  onBranch={(...args) => {
                    onBranch(...args);
                    setView("frame");
                  }}
                  onLaneEnd={(index) => {
                    onLaneEnd(index);
                    setView("frame");
                  }}
                />
              ) : (
                <div className="scene-editor-canvas">
                  {scene && type === 'conditional' ? (
                    <ConditionalFlow scene={scene} scenes={scenes} statLabels={statLabels} write={write && !busy}
                      onCondition={() => openDialog({ kind: 'condition' })}
                      onTarget={(key, title) => pickTarget(`${title}: trẻ sẽ xem cảnh nào?`, scene[key], id => update({ [key]: id }))}
                      onGo={id => setIdx(scenes.findIndex(item => item.id === id))}
                      onMap={() => setView('map')} />
                  ) : scene ? (
                    <SceneStage
                      key={`${scene.id}-${personalizing}`}
                      scene={previewScene}
                      scenes={preview.scenes}
                      sprites={preview.sprites}
                      write={write && !busy}
                      update={updateCurrent}
                      personalized={personalizing}
                      baseScene={scene}
                      onOpenMinigame={() => openDialog({ kind: 'minigame', initialTab: 'visual', answers: personalizing ? { ...answers } : undefined })}
                      onInspectChange={updateInspect}
                      onOpenInspect={write && !busy ? configureInspect : undefined}
                      onPickHotspot={write && !busy && scene.inspect && ['inspect', 'scene', 'cutscene'].includes(scene.type) ? configureHotspot : undefined}
                      onSpeakerRoleChange={update}
                      onCharacterChange={(index, patch) => {
                        if (personalizing && patch.src) onCharacterAppearance(index, answers.gender, answers.age, patch.src);
                        else update({ characters: scene.characters.map((item, i) => i === index ? { ...item, ...patch } : item) });
                      }}
                      onCharacterRemove={index => update({ characters: scene.characters.filter((_, i) => i !== index) })}
                      onOptionText={updateOptionText}
                      onBackground={personalizing ? () => onPickImage(url => onBackgroundAppearance(answers.gender, answers.age, url)) : onPickBackground}
                      onResetBackground={personalizing && backgroundAppearanceDefinition(scene, answers.gender, content.personalization?.tokens)?.def[`age:${answers.age}`]
                        ? () => onBackgroundAppearance(answers.gender, answers.age, '') : undefined}
                      onAddCharacter={onAddCharacter}
                      onOpenLock={(index) =>
                        openDialog({ kind: "lock", index })
                      }
                    />
                  ) : (
                    <p className="scene-schema-status">
                      Chương chưa có cảnh nào. Bấm “Thêm cảnh” để bắt đầu.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
          {view === 'frame' && scene && (type === 'choice' || scene.inspect) && <div className="scene-content-area" aria-label="Soạn nội dung tương tác">
            {view === "frame" && scene && type === "choice" && (
              <ChoicePanel
                scene={scene}
                previewScene={previewScene}
                onOptionText={updateOptionText}
                scopeLabel={personalizing ? labelText(`interest:${answers.interest}`) : undefined}
                scenes={scenes}
                write={write && !busy}
                statLabels={statLabels}
                setOptions={(options) => update({ options })}
                openDialog={openDialog}
                pickTarget={pickTarget}
              />
            )}
            {view === "frame" &&
              scene &&
              scene.inspect && (
                <InspectPanel
                  scene={previewScene}
                  write={write && !busy}
                  update={update}
                  onChange={updateInspect}
                  scopeLabel={personalizing ? labelText(`interest:${answers.interest}`) : undefined}
                  onPickImage={onPickImage}
                  onConfigure={configureInspect}
                  onHotspot={['inspect', 'scene', 'cutscene'].includes(scene.type) ? configureHotspot : undefined}
                  onRemove={!personalizing && write && !busy ? () => {
                    const id = scene.inspect.id;
                    const used = scenes.some(item => JSON.stringify({ condition: item.condition, options: item.options, requiredInspections: item.requiredInspections }).includes(`inspected:${id}`) || item.requiredInspections?.includes(id));
                    if (used) return 'Nút này đang được dùng trong điều kiện. Hãy gỡ các yêu cầu xem nút này trước khi bỏ nút.';
                    update({ inspect: undefined });
                  } : undefined}
                />
              )}
          </div>}
          {panel && view === "frame" && (
            <aside className="scene-inspector" aria-label="Thuộc tính cảnh">
              <div className="scene-inspector-scroll">
              {scene ? (
                <>
                  <div className="scene-inspector-heading">
                    <h2>Cảnh {idx + 1}</h2>
                    <span>{TYPE_LABEL[type] || type}</span>
                    <code title="Mã cảnh, không đổi khi chèn hoặc xoá cảnh khác">
                      {scene.id}
                    </code>
                  </div>
                  {personalizing && <div className="personalization-tabs scene-inspector-tabs" role="group" aria-label="Nội dung cá nhân hóa">
                    {[['dialogue', 'Lời thoại'], ['characters', 'Nhân vật'], ['minigame', 'Mini-game']].map(([value, label]) => <button type="button" key={value} aria-pressed={personalTab === value} onClick={() => setPersonalTab(value)}>{label}</button>)}
                  </div>}
                  {(!personalizing || personalTab === 'dialogue') && <>
                  <fieldset
                    disabled={!write || busy}
                    className="inspector-group"
                  >
                    <label>
                      Tiêu đề cảnh
                      <input
                        value={scene.title || ""}
                        onChange={(event) =>
                          update({ title: event.target.value })
                        }
                        placeholder="Tên ngắn để bạn dễ tìm"
                      />
                    </label>
                  </fieldset>
                  {type === "conditional" && (
                    <section
                      className="inspector-group"
                      aria-labelledby="group-cond"
                    >
                      <h3 id="group-cond">Cách chuyển cảnh</h3>
                      <p className="scene-hint">Chọn việc cần kiểm tra và cảnh trẻ sẽ xem ngay trong khung bên trái.</p>
                    </section>
                  )}
                  {type !== 'conditional' && <section
                    className="inspector-group"
                    aria-labelledby="group-next"
                  >
                    <h3 id="group-next">Đi tiếp</h3>
                    {isLinear(scene) && (
                      <TargetButton
                        label="Sau cảnh này sang"
                        targetId={scene[nextKeyOf(scene)]}
                        scenes={scenes}
                        write={write && !busy}
                        onOpen={() =>
                          pickTarget(
                            "Sau cảnh này sang cảnh nào?",
                            scene[nextKeyOf(scene)],
                            (id) => update({ [nextKeyOf(scene)]: id }),
                          )
                        }
                      />
                    )}
                    {type === "choice" &&
                      (() => {
                        const summary = branchSummary(scenes, scene);
                        return (
                          <div className="branch-summary">
                            <p>
                              <b>{summary.options} lựa chọn</b> dẫn tới{" "}
                              <b>
                                {summary.targets}{" "}
                                {summary.targets === 1
                                  ? "đích"
                                  : "đích khác nhau"}
                              </b>
                              {summary.straight
                                ? `, ${summary.straight} lựa chọn đi thẳng về điểm nhập`
                                : ""}
                              .
                            </p>
                            <p>
                              {summary.join != null ? (
                                <>
                                  Các nhánh nhập lại ở{" "}
                                  <b>cảnh {summary.join + 1}</b>
                                  {scenes[summary.join]
                                    ? `: ${sceneLabel(scenes[summary.join])}`
                                    : ""}
                                  .
                                </>
                              ) : (
                                "Các nhánh không nhập lại (mỗi nhánh tự đi tới kết)."
                              )}
                            </p>
                            <button
                              type="button"
                              className="scene-text-button"
                              onClick={() => setView("map")}
                            >
                              Xem trên bản đồ truyện
                            </button>
                          </div>
                        );
                      })()}
                    {type === "ending" && (
                      <p className="scene-hint">
                        Hết chương. Game chọn kết theo kết quả chơi của trẻ.
                      </p>
                    )}
                  </section>}
                  {type === "minigame" && (
                    <section
                      className="inspector-group"
                      aria-labelledby="group-game"
                    >
                      <h3 id="group-game">Mini-game</h3>
                      <p className="scene-hint">
                        {schema?.minigameKinds?.[scene.game?.kind]?.label ||
                          scene.game?.kind ||
                          "Chưa chọn loại"}
                        {schema?.minigameKinds?.[scene.game?.kind]
                          ? schema.minigameKinds[scene.game.kind].graded
                            ? ", có chấm điểm"
                            : ", luyện tập"
                          : ""}
                      </p>
                      <button
                        type="button"
                        className="inspector-wide"
                        disabled={!write || busy}
                        onClick={() => openDialog({ kind: "minigame" })}
                      >
                        Soạn chữ, đáp án, con số
                      </button>
                    </section>
                  )}
                  {voiceSection}
                  {!personalizing && <section className="inspector-group" aria-label="Soạn cấu trúc cảnh"><h3>Nội dung và hành động</h3>
                    {!scene.inspect && ['dialogue', 'choice', 'inspect', 'summary', 'cutscene'].includes(type) && <button type="button" disabled={!write || busy} onClick={() => update({ inspect: { id: `${scene.id}_INS_${authoringId('info')}`, buttonText: 'Xem thông tin', dataText: '', popupImage: '' } })}><Plus size={15} />Thêm nội dung mở khi bấm</button>}
                    <button type="button" disabled={!write || busy} onClick={onSceneSettings}>Điều kiện đi tiếp &amp; kết quả</button>
                    <p className="studio-muted">Yêu cầu xem thông tin, cộng/trừ điểm hoặc ghi nhớ việc trẻ đã làm.</p>
                  </section>}
                  {write && (
                    <div className="scene-inspector-actions inspector-group">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onDuplicate}
                      >
                        <Copy size={15} />
                        Nhân đôi cảnh
                      </button>
                      <button
                        type="button"
                        className="scene-delete"
                        disabled={busy}
                        onClick={onDelete}
                      >
                        <Trash2 size={15} />
                        Xóa cảnh
                      </button>
                    </div>
                  )}
                  {!personalizing && <details className="scene-advanced">
                    <summary>Nâng cao</summary>
                    <fieldset disabled={!write || busy}>
                      <label>
                        Người nói (tên hiển thị)
                        <input
                          value={previewScene.speaker || ""}
                          onChange={(event) =>
                            updateCurrent({ speaker: event.target.value })
                          }
                          placeholder="Ví dụ: An"
                        />
                      </label>
                      <div className="scene-background-picker">
                        <span>Ảnh nền</span>
                        {previewScene.background ? <img src={previewScene.background} alt="Ảnh nền hiện tại" /> : <small>Chưa chọn ảnh nền</small>}
                        <button type="button" onClick={onPickBackground}>
                          <ImagePlus size={16} /> Chọn ảnh nền
                        </button>
                      </div>
                      {type === "choice" &&
                        scene.options?.map((option, index) => (
                          <ChoiceConditions
                            key={`${scene.id}/${option.id || index}`}
                            option={option}
                            index={index}
                            raw={conditionDrafts[`${scene.id}/${index}`]}
                            onCondition={(raw) => editCondition(index, raw)}
                            onReason={(lockedReason) =>
                              setOption(index, { lockedReason })
                            }
                          />
                        ))}
                    </fieldset>
                    {schemaQuery.loading ? (
                      <p role="status" className="scene-schema-status">
                        Đang tải khuôn…
                      </p>
                    ) : schemaQuery.error ? (
                      <p role="alert">
                        {schemaQuery.error}{" "}
                        <button type="button" onClick={schemaQuery.reload}>
                          Tải lại khuôn
                        </button>
                      </p>
                    ) : (
                      <SchemaFields
                        schema={schema}
                        scene={scene}
                        update={update}
                        disabled={!write || busy}
                      />
                    )}
                  </details>}
                  </>}
                  {personalizing && personalTab !== 'dialogue' && <section className="inspector-group personalization-editing">
                    {personalTab === 'characters' && <>
                      <fieldset disabled={!write || busy}><label>Tên nhân vật đang nói<input aria-label="Tên nhân vật theo nhãn" value={previewScene.speaker || ''} onChange={event => updateCurrent({ speaker: event.target.value })} placeholder={scene.speaker || 'Tên hiển thị'} /><small>Tên theo nhãn đang chọn. Để trống để dùng tên gốc.</small></label></fieldset>
                      <CharacterPersonalization scene={scene} preview={previewScene} answers={answers} tokens={content.personalization?.tokens} write={write && !busy} onPickImage={onPickImage} onChange={onCharacterAppearance} />
                    </>}
                    {personalTab === 'minigame' && (scene.game ? <>
                      <p className="scene-hint">Đổi nội dung và ảnh theo sở thích. Bấm Xong trong cửa sổ soạn để áp dụng, rồi Chơi thử để kiểm tra.</p>
                      <button type="button" disabled={!write || busy} onClick={() => openDialog({ kind: 'minigame', initialTab: 'visual', answers: { ...answers } })}>Sửa trên giao diện game</button>
                      <button type="button" disabled={!write || busy} onClick={() => openDialog({ kind: 'minigame', initialTab: 'variants', interest: answers.interest })}>Chỉnh mini-game theo sở thích</button>
                    </> : <p className="scene-hint">Cảnh này không có mini-game. Chọn một cảnh mini-game ở dải cảnh bên dưới.</p>)}
                  </section>}
                </>
              ) : (
                <p className="scene-schema-status">
                  Thêm cảnh đầu tiên để bắt đầu biên tập.
                </p>
              )}
              </div>
            </aside>
          )}
          <SceneTimeline scenes={scenes} previewScenes={preview.scenes} idx={idx} setIdx={setIdx}
            write={write} busy={busy} onAdd={onAdd} onReorder={onReorder} issueScenes={issueScenes}
            trackRef={trackRef} renderThumbnail={item => <Thumbnail scene={item} />} />
        </div>
        </>
      )}
    </section>
  );
}
