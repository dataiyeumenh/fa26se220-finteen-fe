// Soạn chương và chơi thử bằng cùng dữ liệu chapterNV2GameData.
// GET …/draft trả URL ảnh thật; BE đổi lại {{ASSET_BASE}} khi lưu.
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { auth } from '../../api/auth.api'
import { canEdit } from './permissions'
import { studioApi, formatError } from './studioClient'
import { useStudioAction, useStudioResource } from './useStudioResource'
import EditorCanvas from './EditorCanvas'
import { nextSceneId } from './sceneEditing'
import { TYPE_LABEL, duplicateLinked, insertLinked, insertAtPosition, moveScene, removeLinked, sceneLabel, storyIssues } from './storyOps'
import MinigameDialog from './MinigameDialog'
import ContentDialog from './ContentDialog'
import HotspotDialog from './HotspotDialog'
import SceneBehaviorDialog from './SceneBehaviorDialog'
import { CHAPTER_DEFAULTS, SCENE_DEFAULTS, conditionForEditing } from './authoringModel'
import { createGame } from './gameAuthoring'
import { previewPersonalization, pruneEmptyVariants, setBackgroundAppearance, setCharacterAppearance, VOICES } from './variantOps.js'
import { AddSceneDialog, CharacterDialog, ConditionDialog, EffectDialog, PlayDialog, ScenePickerDialog } from './SceneDialogs'
import { prepareDraftV2, parseCondition } from './draftV2'
import { AssetPicker } from './AssetsPage'
import { Btn, Panel } from './ui'
import { normalizeVoiceReading, patchSceneVoice, pendingVoiceBatch, sceneReadText, sceneVoicePlayback, voiceBatchItems, voiceClipUrl, voiceHintApplicable, withSceneVoicePlayback } from './sceneVoice.js'
import { AudioLines, Sparkles } from 'lucide-react'
import { describeDraftWarnings } from './draftWarnings.js'
import { attachSceneRecording, recordingUploadPlan, uploadSceneRecording } from './recordingUploads.js'
import ChapterSettingsDialog from './ChapterSettingsDialog.jsx'

function template(code) {
  const n = Number(code.slice(2))
  return {
    id: `chapter-${n}`,
    title: `Chương ${n}`,
    version: '1.0.0',
    initialStats: { SAVING: 50, HAPPINESS: 50 },
    sprites: {},
    metadata: { chapterId: code },
    scenes: [
      { id: `${code}_SC01`, type: 'dialogue', title: 'Mở đầu', background: '', characters: [], speaker: 'An', speakerId: 'AN', text: 'Lời thoại đầu tiên…', nextSceneId: `${code}_CHOICE` },
      {
        id: `${code}_CHOICE`,
        type: 'choice',
        title: 'Lựa chọn',
        background: '',
        characters: [],
        speaker: 'An',
        speakerId: 'AN',
        text: 'Mình nên làm gì?',
        options: [
          { id: `${code}_A`, text: 'A. Tiết kiệm', nextSceneId: `${code}_END` },
          { id: `${code}_B`, text: 'B. Tiêu ngay', nextSceneId: `${code}_END` },
        ],
      },
      { id: `${code}_END`, type: 'ending', title: 'Kết thúc', background: '', characters: [], nextSceneId: null },
    ],
    endingRules: { priorityOrder: [], endings: [] },
  }
}

/** Gợi ý cách đọc của AI: mỗi câu Nhận (ghi spokenText vào nháp, cần Lưu nháp) hoặc Bỏ. */
function VoiceHints({ hints, scenes, write, onAccept, onDrop, onOpen, onClose }) {
  const number = id => scenes.findIndex(s => s.id === id) + 1
  const applicable = hint => voiceHintApplicable(scenes.find(scene => scene.id === hint.sceneId), hint)
  return <Panel className="studio-voice-panel studio-voice-panel--hints" title={<span className="studio-voice-title"><span className="studio-voice-icon"><Sparkles size={21} aria-hidden="true" /></span>Gợi ý cách đọc cho giọng</span>} actions={<>
    {write && hints.suggestions.length > 1 && <Btn tone="primary" disabled={!hints.suggestions.some(applicable)} onClick={() => onAccept(null, true)}>Nhận tất cả</Btn>}
    <Btn onClick={onClose}>Đóng</Btn>
  </>}>
    <p className="studio-muted">Gợi ý áp dụng cho lời thoại bản gốc của chương. Với lời thoại riêng theo sở thích, chỉnh ô “Cách đọc cho giọng” tại bản cá nhân hóa.</p>
    {!hints.suggestions.length && <p>Không còn gợi ý nào.</p>}
    <ul className="studio-voice-items">{hints.suggestions.map(hint => <li key={hint.sceneId} className="studio-voice-item">
      <button type="button" className="text-xs text-blue-700 underline" onClick={() => onOpen(hint.sceneId)}>Cảnh {number(hint.sceneId)}</button>
      <p className="mt-1 text-sm text-slate-500">{hint.text}</p>
      <p className="mt-1 text-sm font-semibold">Đọc là: {hint.suggestion}</p>
      {!!hint.reasons?.length && <p className="text-xs text-slate-500">Vì: {hint.reasons.join(', ')}</p>}
      {!applicable(hint) && <p role="status" className="studio-muted">Câu thoại hoặc cách đọc đã thay đổi. Lưu nháp rồi lấy gợi ý mới.</p>}
      {write && <div className="mt-2 flex gap-2"><Btn tone="primary" disabled={!applicable(hint)} onClick={() => onAccept(hint)}>Nhận</Btn><Btn onClick={() => onDrop(hint)}>Bỏ</Btn></div>}
    </li>)}</ul>
  </Panel>
}

const VOICE_LABEL = { MISSING: 'Cần sinh', FAILED: 'Lỗi — sinh lại', PENDING: 'Đang sinh…', READY: 'Đã có giọng' }
const VOICE_TONE = { MISSING: 'text-amber-700', FAILED: 'text-red-700', PENDING: 'text-blue-700', READY: 'text-emerald-700' }

/** Only the clips submitted in this render action, including their completed results. */
function VoiceRenderList({ voice, batch, scenes, onOpen, onClose }) {
  const number = id => scenes.findIndex(s => s.id === id) + 1
  const speaker = id => scenes.find(s => s.id === id)?.speaker
  const items = voiceBatchItems(batch, voice)
  const ready = items.filter(item => item.status === 'READY').length
  const failed = items.filter(item => item.status === 'FAILED').length
  return <Panel className="studio-voice-panel studio-voice-panel--render" title={<span className="studio-voice-title"><span className="studio-voice-icon"><AudioLines size={21} aria-hidden="true" /></span>Sinh giọng đọc</span>} actions={<>
    <Btn onClick={onClose}>Đóng</Btn>
  </>}>
    <p role="status">{ready === items.length ? `Đã sinh xong ${ready} câu trong lần này. Bấm phát để nghe thử.` : `Lần sinh này: ${ready}/${items.length} câu đã xong${failed ? `, ${failed} câu lỗi` : ''}.`}</p>
    <p className="studio-muted">Danh sách gồm các giọng của những bản cá nhân hóa. Bảng sửa và chơi thử dùng giọng của bản đang chọn.</p>
    <ul className="studio-voice-items">{items.map((item, index) => {
      const source = scenes.find(scene => scene.id === item.sceneId)
      const sameReading = items.filter(other => other.sceneId === item.sceneId && normalizeVoiceReading(other.readText) === normalizeVoiceReading(item.readText))
      const matchesSource = source && (!item.readText || normalizeVoiceReading(item.readText) === normalizeVoiceReading(sceneReadText(source)))
        && (!item.speakerId || item.speakerId === source.speakerId)
        && (source.voice ? source.voice === item.profile : new Set(sameReading.map(other => other.profile)).size <= 1)
      const playback = sceneVoicePlayback({ id: item.sceneId, text: item.readText, voice: item.profile, speakerId: item.speakerId,
        voiceUrl: voiceClipUrl(item) || (matchesSource ? source.voiceUrl : undefined) }, [item])
      return <li key={`${item.sceneId}-${index}`} className="studio-voice-item">
      <div className="flex items-center justify-between gap-2 text-xs">
        <button type="button" className="text-blue-700 underline" onClick={() => onOpen(item.sceneId)}>
          Cảnh {number(item.sceneId)} · {speaker(item.sceneId) || item.speakerId}
        </button>
        <span className={`studio-voice-status font-semibold ${VOICE_TONE[item.status] || ''}`}>{VOICE_LABEL[item.status] || item.status}</span>
      </div>
      <p className="mt-1 text-sm">{item.readText}</p>
      <p className="text-xs text-slate-500">Nguồn: {item.source === 'UPLOAD' ? 'Bản thu tải lên' : 'Giọng máy'} · Giọng: {VOICES.find(([id]) => id === item.profile)?.[1] || item.profile}{item.error ? ` · ${item.error}` : ''}</p>
      {item.status === 'READY' && playback.voiceUrl && <audio controls preload="none" src={playback.voiceUrl} aria-label={`Nghe giọng cảnh ${number(item.sceneId)} — ${item.profile || 'mặc định'}`} />}
      {item.status === 'READY' && !playback.voiceUrl && <p className="studio-muted">Đã sinh giọng nhưng phản hồi thiếu mã tệp audio hợp lệ.</p>}
    </li>})}</ul>
  </Panel>
}

export default function EditorPage({ notify, code, onNavigationStateChange, saveRef }) {
  const [search, setSearch] = useSearchParams()
  const [meta, setMeta] = useState(null)
  const [content, setContent] = useState(null)
  const [idx, setIdx] = useState(0)
  const [json, setJson] = useState(null) // chuỗi khi đang ở chế độ JSON
  const [picking, setPicking] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [dirty, setDirtyState] = useState(false)
  const dirtyRef = useRef(false)
  const setDirty = useCallback(value => { dirtyRef.current = value; setDirtyState(value) }, [])
  const [attempt, setAttempt] = useState(0)
  const [warnings, setWarnings] = useState([])
  const [refreshError, setRefreshError] = useState('')
  const [conditionDrafts, setConditionDrafts] = useState({})
  const [voice, setVoice] = useState(null) // trạng thái giọng từng câu (GET …/voice): READY / MISSING / PENDING / FAILED
  const [voiceList, setVoiceList] = useState(false)
  const [voiceBatch, setVoiceBatch] = useState(null)
  const [voiceHints, setVoiceHints] = useState(null) // gợi ý cách đọc của AI — chưa ghi vào nháp tới khi người soạn bấm Nhận
  const voiceToolsRef = useRef(null)
  useEffect(() => { if (voiceList || voiceHints) voiceToolsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [voiceList, voiceHints])
  const [history, setHistory] = useState({ past: [], future: [] })
  const [notice, setNotice] = useState(null) // ví dụ "Đã xoá cảnh 3" kèm nút Hoàn tác
  const [dialog, setDialog] = useState(null)
  const lastEdit = useRef({ key: null, at: 0 })
  const { busy, run } = useStudioAction(notify)
  const recordingScope = useRef(null)
  useEffect(() => {
    const scope = { code }
    recordingScope.current = scope
    return () => { if (recordingScope.current === scope) recordingScope.current = null }
  }, [code])
  useEffect(() => {
    onNavigationStateChange?.({ dirty, busy })
    return () => onNavigationStateChange?.({ dirty: false, busy: false })
  }, [dirty, busy, onNavigationStateChange])
  const write = canEdit(auth.getSnapshot().actor) && meta?.status !== 'SUBMITTED'
  const pendingForm = Boolean(write && dialog && dialog.kind !== 'play')
  const schemaLoader = useCallback(() => studioApi.get('/api/studio/scene-schema'), [])
  const schemaQuery = useStudioResource(schemaLoader, { autoRefresh: false })

  useEffect(() => {
    let active = true
    const fresh = search.get('new') && canEdit(auth.getSnapshot().actor)
    const request = fresh ? Promise.resolve({ draft: { status: 'MỚI', revision: 0 }, content: template(code) }) : studioApi.get(`/api/studio/chapters/${encodeURIComponent(code)}/draft`)
    request.then(result => {
      if (!active) return
      setMeta(result.draft); setContent(prepareDraftV2(result.content)); setWarnings(describeDraftWarnings(result.warnings || [], result.content?.scenes || [])); setIdx(0); setLoadError('')
    }).catch(error => { if (active) setLoadError(formatError(error)) })
    return () => { active = false }
  }, [code, search, attempt])
  const loadVoice = useCallback(() => studioApi.get(`/api/studio/chapters/${encodeURIComponent(code)}/voice`).then(result => { setVoice(result); return result }).catch(() => null), [code])
  useEffect(() => { if (meta?.revision) loadVoice() }, [meta?.revision, loadVoice])
  useEffect(() => {
    if (!voice?.pending) return
    // Keep retrying transient failures; READY items link directly to the local
    // draft, including unsaved edits, without replacing it with a server copy.
    let active = true
    let timer
    const poll = async () => {
      const next = await studioApi.get(`/api/studio/chapters/${encodeURIComponent(code)}/voice`).catch(() => null)
      if (!active) return
      if (!next) { timer = setTimeout(poll, 4000); return }
      setVoice(next)
      if (!next.pending) {
        if (next.failed) notify(`Xong giọng — ${next.failed} câu lỗi, bấm Sinh giọng để thử lại`)
        else notify('Đã sinh xong giọng đọc', true)
      }
    }
    timer = setTimeout(poll, 4000)
    return () => { active = false; clearTimeout(timer) }
  }, [voice, code, notify])
  useEffect(() => {
    if (!dirty && !pendingForm) return
    // Closing/reloading a browser tab requires the native warning; in-app navigation uses a popup.
    const warn = event => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pendingForm])

  const scenes = content?.scenes || []
  const scene = scenes[idx] || scenes[0]
  const stats = schemaQuery.data?.stats || []
  const canChange = write && !busy && !!content
  /* hoàn tác / làm lại: chụp cả chương trước mỗi thay đổi; gõ liên tục vào cùng một ô gộp thành một bước */
  const remember = (mergeKey) => {
    const now = Date.now(), last = lastEdit.current
    lastEdit.current = { key: mergeKey, at: now }
    if (mergeKey && last.key === mergeKey && now - last.at < 1500) return
    setHistory(h => ({ past: [...h.past.slice(-79), { content, idx }], future: [] }))
  }
  const commit = (next, nextIdx = idx, mergeKey) => { if (!canChange) return; remember(mergeKey); setContent(next); setIdx(nextIdx); setDirty(true) }
  const update = (patch) => commit({ ...content, scenes: scenes.map((s, i) => (i === idx ? patchSceneVoice(s, patch) : s)) }, idx, `${scene?.id}:${Object.keys(patch).join(',')}`)
  const step = (from, to) => {
    if (!history[from].length || !canChange) return
    const target = history[from].at(-1)
    setHistory(h => ({ [from]: h[from].slice(0, -1), [to]: [...h[to], { content, idx }] }))
    lastEdit.current = { key: null, at: 0 }
    setContent(target.content); setIdx(Math.min(target.idx, (target.content.scenes?.length || 1) - 1)); setDirty(true); setNotice(null)
  }
  const undo = () => step('past', 'future')
  const redo = () => step('future', 'past')
  const announce = text => setNotice({ text, undo: true })
  useEffect(() => {
    const onKey = event => {
      if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase()) || json !== null) return
      if (event.target.closest?.('input, textarea, select, [contenteditable]')) return // ô đang gõ: để trình duyệt tự hoàn tác chữ
      event.preventDefault()
      if (event.key.toLowerCase() === 'y' || event.shiftKey) redo(); else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 8000)
    return () => clearTimeout(timer)
  }, [notice])

  const editCondition = (index, raw) => {
    if (!write || busy) return
    setConditionDrafts(previous => ({ ...previous, [`${scene.id}/${index}`]: raw }))
    setDirty(true)
    try {
      const condition = parseCondition(raw)
      update({ options: scene.options.map((option, i) => {
        if (i !== index) return option
        const next = { ...option }
        if (condition === undefined) delete next.condition
        else next.condition = condition
        return next
      }) })
    } catch { /* Keep incomplete JSON visible until the author fixes it. */ }
  }
  const suggestVoice = () => {
    if (!write || busy || dirty || pendingForm) return
    const sources = Object.fromEntries(scenes.map(scene => [scene.id, scene.spokenText || null]))
    void run(
    () => studioApi.post(`/api/studio/chapters/${encodeURIComponent(code)}/voice/suggest`),
    result => result.aiCalls ? `AI gợi ý ${result.suggestions.length} câu (${result.aiCalls} lần gọi)` : 'Không có câu nào cần đổi cách đọc.',
    result => setVoiceHints({ ...result, code, suggestions: (result.suggestions || []).map(hint => ({ ...hint, sourceSpokenText: sources[hint.sceneId] })) }),
  )
  }
  const renderVoice = () => {
    if (!write || busy || dirty) return
    void run(async () => {
      const before = await studioApi.get(`/api/studio/chapters/${encodeURIComponent(code)}/voice`)
      const batch = pendingVoiceBatch(before)
      setVoice(before)
      if (!batch.length) { setVoiceList(false); setVoiceBatch(null); return { queued: 0, alreadyPending: 0 } }
      const result = await studioApi.post(`/api/studio/chapters/${encodeURIComponent(code)}/voice`)
      if (!result.queued && !result.alreadyPending) { setVoiceList(false); setVoiceBatch(null); await loadVoice(); return result }
      setVoiceBatch({ code, items: batch })
      setVoiceList(true)
      // Start polling even if the status refresh temporarily fails after enqueue.
      setVoice({ ...before, pending: result.queued + result.alreadyPending || before.pending,
        items: before.items.map(item => item.status === 'MISSING' || item.status === 'FAILED' ? { ...item, status: 'PENDING' } : item) })
      await loadVoice()
      return result
    }, r => r.queued + r.alreadyPending === 0 ? 'Không có câu mới cần sinh giọng.'
      : `Đang sinh ${r.queued + r.alreadyPending} câu` + (r.dispatched ? '' : ` — chưa gọi được máy sinh: ${r.dispatchNote}`))
  }
  const acceptHint = (hint, all = false) => {
    if (!canChange) return
    const picked = (all ? voiceHints.suggestions : [hint]).filter(item => voiceHintApplicable(scenes.find(scene => scene.id === item.sceneId), item))
    if (!picked.length) return notify('Lời thoại hoặc cách đọc đã thay đổi. Lưu nháp rồi lấy gợi ý mới.')
    const byId = Object.fromEntries(picked.map(item => [item.sceneId, item.suggestion]))
    commit({ ...content, scenes: scenes.map(s => (s.id in byId ? patchSceneVoice(s, { spokenText: byId[s.id] }) : s)) })
    setVoiceHints({ ...voiceHints, suggestions: voiceHints.suggestions.filter(item => !picked.includes(item)) })
  }
  const dropHint = hint => setVoiceHints({ ...voiceHints, suggestions: voiceHints.suggestions.filter(item => item !== hint) })
  const uploadRecordings = (files, targetSceneId, answers) => {
    if (!write || busy) return
    if (dirty || !meta?.revision || json !== null || pendingForm) {
      notify('Lưu nháp và đóng cửa sổ đang sửa trước khi tải bản thu.')
      return
    }
    const scope = recordingScope.current
    const personalAnswers = answers ? { ...answers } : null
    void run(async () => {
      const plan = recordingUploadPlan(files, scenes, targetSceneId)
      const uploads = [], errors = []
      for (const { file, sceneId } of plan) {
        try { uploads.push(await uploadSceneRecording(code, sceneId, file)) }
        catch (error) { errors.push(`${file.name}: ${formatError(error)}`) }
      }
      if (!uploads.length) throw new Error(errors.join('\n'))
      return { uploads, errors }
    }, result => `Đã tải và gắn ${result.uploads.length} bản thu. Bấm Lưu nháp để lưu thay đổi.`, result => {
      if (recordingScope.current !== scope) return
      const byScene = new Map(result.uploads.map(upload => [upload.sceneId, upload.voice]))
      commit({ ...content, scenes: scenes.map(item => byScene.has(item.id) ? attachSceneRecording(item, byScene.get(item.id), personalAnswers) : item) })
      if (result.errors.length) notify(result.errors.join('\n'))
    })
  }
  const go = (id) => {
    const i = scenes.findIndex(s => s.id === id)
    if (i < 0) notify(`Không tìm thấy cảnh "${id}"`)
    else setIdx(i)
  }

  const save = useCallback(async ({ leaving = false } = {}) => {
    if (!write || busy) return { saved: false, error: busy ? 'Đang xử lý bản nháp. Vui lòng chờ.' : 'Bạn không có quyền lưu bản nháp này.' }
    const invalid = message => { notify(message); return { saved: false, error: message } }
    if (pendingForm) return invalid('Hoàn tất hoặc đóng cửa sổ đang mở trước khi lưu nháp. Thay đổi trong cửa sổ đó chưa được áp dụng vào bản soạn.')
    if (json === null) {
      for (const [key, raw] of Object.entries(conditionDrafts)) {
        if (!(content?.scenes || []).some(scene => key.startsWith(`${scene.id}/`))) continue
        try { parseCondition(raw) } catch (error) { return invalid(`Điều kiện ${key}: ${formatError(error)}`) }
      }
    }
    let body = content
    if (json !== null) {
      try {
        body = JSON.parse(json)
      } catch (e) {
        return invalid(formatError(e))
      }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.scenes) || !body.scenes.length) return invalid('Nội dung phải là đối tượng JSON có ít nhất một scene.')
    body = pruneEmptyVariants(prepareDraftV2(body))
    let failure = ''
    let didRefresh = false
    const saved = await run(async () => {
      const saved = await studioApi.put(`/api/studio/chapters/${encodeURIComponent(code)}/draft`, body).catch(error => { failure = formatError(error); throw error })
      try {
        const refreshed = await studioApi.get(`/api/studio/chapters/${encodeURIComponent(code)}/draft`)
        return { saved, refreshed }
      } catch (error) { return { saved, refreshError: formatError(error) } }
    }, 'Đã lưu nháp ' + code, result => {
      didRefresh = Boolean(result.refreshed)
      if (result.refreshed) setMeta(result.refreshed.draft)
      setContent(prepareDraftV2(result.refreshed?.content || body)); setJson(null); setHistory({ past: [], future: [] }); setDirty(false); setConditionDrafts({})
      setWarnings(describeDraftWarnings(result.saved?.warnings || [], body.scenes))
      setRefreshError(result.refreshError || '')
    })
    if (saved && didRefresh && search.has('new') && !leaving) setSearch({}, { replace: true })
    return { saved, error: saved ? '' : failure || 'Chưa lưu được bản nháp. Vui lòng thử lại.' }
  }, [write, busy, pendingForm, json, conditionDrafts, notify, content, code, run, setDirty, search, setSearch])
  useImperativeHandle(saveRef, () => ({ save, get dirty() { return dirtyRef.current || pendingForm } }), [save, pendingForm])

  /* chèn / xoá / nhân đôi không làm đứt mạch: câu hỏi mới thì mọi lựa chọn về cảnh kế cũ, xoá thì cảnh trước nối sang cảnh sau */
  const addScene = (type, gameKind) => {
    const position = dialog?.position ?? scenes.length;
    const source = scenes[position - 1] || scenes[position];
    const id = nextSceneId(code, scenes)
    const fresh = { id, type, title: '', background: source?.background || '', characters: structuredClone(source?.characters || []) }
    if (['dialogue', 'summary', 'cutscene', 'ending', 'choice', 'inspect'].includes(type)) fresh.text = ''
    if (type === 'reflection') fresh.prompt = ''
    if (type === 'choice') { fresh.prompt = ''; fresh.options = [{ id: `${id}_OPT1`, text: '' }, { id: `${id}_OPT2`, text: '' }] }
    if (type === 'inspect') fresh.inspect = { id: `${id}_INS`, buttonText: 'Bấm để xem', dataText: '' }
    if (type === 'conditional') fresh.condition = { all: [] }
    if (type === 'minigame') {
      fresh.game = createGame(gameKind, `${id}_GAME`)
    }
    const result = insertAtPosition(scenes, position, fresh)
    commit({ ...content, scenes: result.scenes }, result.index)
    setDialog(null)
    announce(type === 'choice' ? 'Đã thêm câu hỏi. Mọi lựa chọn tạm đi về cảnh kế cũ; đổi “Bấm xong thì sang” để tạo nhánh riêng.' : `Đã thêm ${(TYPE_LABEL[type] || 'cảnh').toLowerCase()} ở cảnh ${result.index + 1}.`)
  }
  const reorderScene = (from, position) => {
    if (!canChange) return;
    const result = moveScene(scenes, from, position);
    if (result.scenes === scenes) return;
    commit({ ...content, scenes: result.scenes }, result.index);
    announce(`Đã chuyển cảnh ${from + 1} đến vị trí ${result.index + 1}. ${result.linked ? 'Thứ tự chơi đã cập nhật theo các cảnh.' : 'Các liên kết đường chơi được giữ nguyên; xem trong Bản đồ truyện.'}`);
  }
  const duplicateScene = () => {
    if (!scene) return
    const result = duplicateLinked(scenes, idx, nextSceneId(code, scenes))
    commit({ ...content, scenes: result.scenes }, result.index)
    announce(`Đã nhân đôi thành cảnh ${result.index + 1}.`)
  }
  const deleteScene = () => {
    if (!scene) return
    if (scenes.length <= 1) return notify('Chương cần ít nhất một cảnh.')
    const result = removeLinked(scenes, idx)
    commit({ ...content, scenes: result.scenes }, result.index)
    announce(`Đã xoá cảnh ${idx + 1}${result.to ? '. Cảnh trước nối thẳng sang cảnh sau' : ''}.`)
  }
  /* bản đồ: tạo nhánh riêng cho một lựa chọn đang đi thẳng về điểm nhập; thêm cảnh ở cuối một làn */
  const createBranch = (questionIndex, optionIndex, joinIndex) => {
    const question = scenes[questionIndex], id = nextSceneId(code, scenes)
    const fresh = { id, type: 'dialogue', title: '', text: '', background: question.background || '', characters: structuredClone(question.characters || []), nextSceneId: joinIndex != null ? scenes[joinIndex].id : null }
    const next = scenes.map((item, i) => (i === questionIndex ? { ...item, options: item.options.map((option, k) => (k === optionIndex ? { ...option, nextSceneId: id } : option)) } : item))
    next.splice(questionIndex + 1, 0, fresh)
    commit({ ...content, scenes: next }, questionIndex + 1)
    announce(`Đã tạo nhánh riêng cho lựa chọn ${optionIndex + 1} ở cảnh ${questionIndex + 2}; xong cảnh đó thì về chỗ các làn nhập lại.`)
  }
  const addLaneEnd = lastIndex => {
    const id = nextSceneId(code, scenes), last = scenes[lastIndex]
    const result = insertLinked(scenes, lastIndex, { id, type: 'dialogue', title: '', text: '', background: last.background || '', characters: structuredClone(last.characters || []) })
    commit({ ...content, scenes: result.scenes }, result.index)
    announce(`Đã thêm cảnh ${result.index + 1} ở cuối làn.`)
  }
  const setOption = (index, patch) => update({ options: scene.options.map((option, k) => {
    if (k !== index) return option
    const next = { ...option, ...patch }
    for (const key of Object.keys(patch)) if (patch[key] === undefined) delete next[key]
    return next
  }) })

  const toggleJson = () => {
    if (json === null) {
      for (const raw of Object.values(conditionDrafts)) { try { parseCondition(raw) } catch { return notify('Hãy sửa JSON điều kiện chưa hợp lệ trước khi đổi chế độ.') } }
      setJson(JSON.stringify(content, null, 2)); return
    }
    try {
      const parsed = JSON.parse(json)
      if (!parsed || !Array.isArray(parsed.scenes)) throw new Error('Cần mảng scenes trong nội dung chương.')
      setContent(prepareDraftV2(parsed)); setIdx(0); setJson(null); setConditionDrafts({}); setHistory({ past: [], future: [] })
    } catch (error) { notify(formatError(error)) }
  }
  if (loadError) return <Panel title={code}><p role="alert">{loadError}</p><Btn onClick={() => { setLoadError(''); setAttempt(value => value + 1) }}>Thử lại</Btn></Panel>
  if (!content) return <p role="status">Đang tải {code}…</p>
  const option = dialog?.index != null ? scene?.options?.[dialog.index] : null
  const close = () => setDialog(null)
  const playDraft = (answers, fromStart = false) => {
    try {
      const preview = json === null ? content : JSON.parse(json)
      if (!preview || !Array.isArray(preview.scenes) || !preview.scenes.length)
        throw new Error('Nội dung JSON cần có ít nhất một cảnh để chơi thử.')
      const currentIndex = preview.scenes.findIndex(item => item.id === scene?.id)
      setDialog({ kind: 'play', content: prepareDraftV2(previewPersonalization(preview, answers || {})), startIndex: fromStart ? 0 : Math.max(0, currentIndex) })
    } catch (error) { notify(formatError(error)) }
  }
  return <>
    <EditorCanvas code={code} content={content} meta={meta} scenes={scenes} scene={scene} idx={idx} setIdx={setIdx}
      onCharacterAppearance={(index, gender, age, url) => commit(setCharacterAppearance(content, scene.id, index, gender, age, url))}
      onBackgroundAppearance={(gender, age, url) => commit(setBackgroundAppearance(content, scene.id, gender, age, url))}
      write={write} busy={busy} dirty={dirty} json={json}
      onChapterSettings={() => setDialog({ kind: 'chapter-settings' })}
      onSceneSettings={() => setDialog({ kind: 'scene-behavior' })}
      setJson={value => { setJson(value); setDirty(true) }} toggleJson={toggleJson} save={save} update={update} schemaQuery={schemaQuery}
      warnings={warnings} refreshError={refreshError} conditionDrafts={conditionDrafts} editCondition={editCondition} onSuggestVoice={suggestVoice} onRenderVoice={renderVoice} voice={voice}
      onUploadRecordings={uploadRecordings} recordingDisabled={dirty || !meta?.revision || json !== null || pendingForm}
      history={{ undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 }} notice={notice} issues={storyIssues(scenes)}
      onAdd={(position = scenes.length) => { if (canChange) setDialog({ kind: 'add', position }) }} onReorder={reorderScene} onDuplicate={duplicateScene} onDelete={deleteScene} onPickBackground={() => setPicking('background')}
      onAddCharacter={() => setDialog({ kind: 'character' })} onPlay={playDraft} openDialog={setDialog} onBranch={createBranch} onLaneEnd={addLaneEnd} onPickImage={apply => setPicking(() => apply)} />
    {((voiceList && voiceBatch?.code === code) || voiceHints?.code === code) && <div className="studio-voice-tools" ref={voiceToolsRef}>
      {voiceList && voiceBatch?.code === code && <VoiceRenderList voice={voice} batch={voiceBatch.items} scenes={scenes} onOpen={id => go(id)} onClose={() => setVoiceList(false)} />}
      {voiceHints?.code === code && <VoiceHints hints={voiceHints} scenes={scenes} write={write} onAccept={acceptHint} onDrop={dropHint} onOpen={id => go(id)} onClose={() => setVoiceHints(null)} />}
    </div>}
    {picking && <AssetPicker chapter={code} notify={notify} onClose={() => setPicking(false)} onPick={asset => {
      if (typeof picking === 'function') picking(asset.url)
      else if (picking === 'character') update({ characters: [...(scene.characters || []), { id: asset.label || 'NHAN_VAT', src: asset.url, position: 'center' }] })
      else update({ background: asset.url })
      setPicking(false)
    }} />}
    {dialog?.kind === 'add' && <AddSceneDialog schema={schemaQuery.data} position={dialog.position} scenes={scenes} onAdd={addScene} onClose={close} />}
    {dialog?.kind === 'chapter-settings' && <ChapterSettingsDialog value={Object.fromEntries(Object.entries(content).filter(([key]) => key in CHAPTER_DEFAULTS))} scenes={scenes} stats={stats} tokens={content.personalization?.tokens} onPickImage={apply => setPicking(() => apply)} onClose={close} onSave={patch => { const next = { ...content }; Object.keys(CHAPTER_DEFAULTS).forEach(key => { delete next[key]; }); commit({ ...next, ...patch }); close(); }} />}
    {dialog?.kind === 'content' && <ContentDialog title={dialog.title} value={dialog.value} defaults={dialog.defaults} scenes={dialog.scenes || scenes} stats={stats} tokens={content.personalization?.tokens} background={dialog.background ?? scene?.background} answers={dialog.answers} scopeLabel={dialog.scopeLabel} scene={scene} sceneType={scene?.type} onPickImage={apply => setPicking(() => apply)} onClose={close} onSave={(value, scenePatch) => { dialog.apply(value, scenePatch); close(); }} />}
    {dialog?.kind === 'hotspot' && <HotspotDialog scene={{ ...scene, background: dialog.background ?? scene.background }} scenes={dialog.scenes || scenes} scopeLabel={dialog.scopeLabel} buttonText={dialog.buttonText} onClose={close} onSave={(hotspot, value, nextSceneId) => { const inspect = { ...value }; if (hotspot) inspect.hotspot = hotspot; else delete inspect.hotspot; update({ inspect, ...(nextSceneId !== scene.nextSceneId ? { nextSceneId } : {}) }); close(); }} />}
    {dialog?.kind === 'scene-behavior' && <SceneBehaviorDialog scene={scene} chapter={{ ...content, id: code }} scenes={scenes} stats={stats} onClose={close} onPickImage={apply => setPicking(() => apply)} onSave={patch => { const next = { ...scene }; Object.keys(SCENE_DEFAULTS).forEach(key => { delete next[key]; }); commit({ ...content, scenes: scenes.map((item, i) => i === idx ? { ...next, ...patch } : item) }); close(); }} />}
    {dialog?.kind === 'target' && <ScenePickerDialog title={dialog.title} scenes={scenes} currentId={dialog.currentId} onClose={close} onPick={id => { dialog.apply(id); close() }} />}
    {dialog?.kind === 'effect' && option && <EffectDialog option={option} stats={stats} onClose={close} onSave={patch => { setOption(dialog.index, patch); close(); notify('Đã cập nhật ảnh hưởng của lựa chọn.', true) }} />}
    {dialog?.kind === 'lock' && option && <ConditionDialog title={`Khoá lựa chọn “${String(option.text || option.label || '').slice(0, 50)}”`} withReason value={conditionForEditing(option.condition, option.requires)} reason={option.lockedReason || option.requires?.lockedReason} scenes={scenes} stats={stats} contextId={scene.id}
      onClose={close} onRemove={() => { setOption(dialog.index, { condition: undefined, lockedReason: undefined, requires: undefined }); close() }}
      onSave={(condition, lockedReason) => { const remaining = Object.fromEntries(Object.entries(option.requires || {}).filter(([key]) => !['minMoney', 'flags', 'inspected', 'lockedReason'].includes(key))); setOption(dialog.index, { condition, lockedReason, requires: Object.keys(remaining).length ? remaining : undefined }); close(); notify('Đã khoá lựa chọn.', true) }} />}
    {dialog?.kind === 'condition' && <ConditionDialog title="Điều kiện rẽ nhánh" value={scene.condition} scenes={scenes} stats={stats} contextId={scene.id}
      outcomes={{ yes: sceneLabel(scenes.find(s => s.id === scene.ifTrueSceneId)), no: sceneLabel(scenes.find(s => s.id === scene.ifFalseSceneId)) }}
      onClose={close} onRemove={() => { update({ condition: { all: [] } }); close() }} onSave={condition => { update({ condition }); close() }} />}
    {dialog?.kind === 'character' && <CharacterDialog sprites={content.sprites} present={(scene.characters || []).map(item => item.id)} onClose={close}
      onLibrary={() => { close(); setPicking('character') }}
      onPick={(id, src, expression) => { const used = new Set((scene.characters || []).map(item => String(item.position).toLowerCase())); update({ characters: [...(scene.characters || []), { id, expression, src, position: ['center', 'right', 'left'].find(p => !used.has(p)) || 'right' }] }); close() }} />}
    {dialog?.kind === 'minigame' && <MinigameDialog personalAnswers={dialog.answers} game={scene.game} tokens={content.personalization?.tokens} initialTab={dialog.initialTab} interest={dialog.interest} kind={schemaQuery.data?.minigameKinds?.[scene.game?.kind]} onClose={close}
      onPickImage={apply => setPicking(() => apply)} onSave={game => { update({ game }); close(); notify('Đã cập nhật mini-game.', true) }} />}
    {dialog?.kind === 'play' && <PlayDialog code={code} content={withSceneVoicePlayback(dialog.content, voice?.items, scenes)} startIndex={dialog.startIndex} onClose={close} onEdit={index => { setIdx(index); close() }} />}
  </>
}
