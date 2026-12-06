import { useCallback, useRef, useState } from 'react'
import { adminDashboardApi } from '../api/adminDashboardApi.js'
import { getArchiveSummary, runArchiveNow } from '../../../../features/studio/archiveApi.js'
import { ARCHIVE_FIELDS, archiveSettingsBody } from '../../../../features/studio/archiveModel.js'
import { fmtTime, formatError } from '../../../../features/studio/studioClient.js'
import { useStudioResource } from '../../../../features/studio/useStudioResource'
import { useToast } from '../../../../features/studio/useToast'
import { Btn, ConfirmDialog, StateBox } from '../../../../features/studio/ui'
import '../../../../features/studio/archive.css'

const MODES = { ON: 'Đang chạy', DRY_RUN: 'Chạy thử: chỉ đánh dấu, chưa cất tệp nào', OFF: 'Đang tắt' }

export default function ArchiveSettingsTab() {
  const loader = useCallback(() => adminDashboardApi.getArchiveSettings(), [])
  const query = useStudioResource(loader)
  const [draft, setDraft] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const running = useRef(false)
  const { notify, view } = useToast()
  const settings = query.data
  const values = draft ?? settings?.values ?? {}
  const execute = async action => {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    try { await action() }
    catch (error) { setError(formatError(error)); notify(formatError(error)) }
    finally { running.current = false; setBusy(false) }
  }
  const prepareSave = event => {
    event.preventDefault()
    void execute(async () => {
      const body = archiveSettingsBody(values)
      const preview = await adminDashboardApi.previewArchiveSettings(body)
      setConfirmation({ type: 'save', body, ...preview })
    })
  }
  const confirm = () => void execute(async () => {
    if (confirmation.type === 'save') await adminDashboardApi.saveArchiveSettings(confirmation.body)
    else {
      const result = await runArchiveNow()
      if (result.aborted) throw new Error(result.note || 'Lượt dọn chưa hoàn tất. Hãy thử lại sau.')
    }
    notify(confirmation.type === 'save' ? 'Đã áp dụng thời hạn mới.' : 'Đã hoàn tất lượt dọn.', true)
    setConfirmation(null)
    setDraft(null)
    query.reload()
  })
  const below = settings ? ARCHIVE_FIELDS.filter(([key]) => settings.values[key] < settings.defaults[key]).map(([key, , , , , label]) => `${label}: ${settings.values[key]}${key === 'keepReleases' ? ' bản' : ' ngày'}`).join('; ') : ''
  return <section className="archive-settings">
    <header className="admin-heading"><div><h1>Tự dọn tệp không dùng</h1><p>Điều chỉnh thời gian giữ ảnh, giọng đọc và bản phát hành không còn dùng.</p></div></header>
    {query.loading ? <StateBox kind="loading">Đang tải thời hạn…</StateBox> : query.error ? <StateBox kind="error" actions={<Btn onClick={query.reload}>Thử lại</Btn>}>{query.error}</StateBox> : settings && <>
      {settings.belowDefault && <div className="archive-settings-warning" role="alert">⚠ Thời hạn đang ngắn hơn bình thường ({below}). Nhớ bấm Về mặc định khi dùng xong, nếu không các tệp đến lúc sẽ bị cất đi trong lần dọn đêm nay.</div>}
      <p role="status">{MODES[settings.mode] || 'Chưa rõ trạng thái'}</p>
      <form className="admin-card archive-settings-form" onSubmit={prepareSave}>
        <fieldset className="archive-settings-fields" disabled={busy || Boolean(confirmation)}>{ARCHIVE_FIELDS.map(([key, label, suffix, min, max]) => <label key={key}>{label}<input type="number" step="1" min={min} max={max} value={values[key] ?? ''} placeholder={String(settings.defaults[key])} onChange={event => setDraft({ ...values, [key]: event.target.value })} />{suffix}</label>)}</fieldset>
        {error && !confirmation && <p role="alert">{error}</p>}
        {settings.updatedAt && <p className="admin-meta">Đổi lần cuối: {settings.updatedByName || '—'}, {fmtTime(settings.updatedAt)}</p>}
        <div className="archive-settings-actions">
          <button className="admin-primary" disabled={busy || Boolean(confirmation)}>Lưu</button>
          <button className="admin-secondary" type="button" disabled={busy || Boolean(confirmation)} onClick={() => void execute(async () => { await adminDashboardApi.saveArchiveSettings({}); setDraft(null); query.reload(); notify('Đã về mặc định.', true) })}>Về mặc định</button>
          <button className="admin-secondary" type="button" disabled={busy || Boolean(confirmation) || settings.mode === 'OFF'} onClick={() => void execute(async () => { const summary = await getArchiveSummary(); setConfirmation({ type: 'run', count: summary.dueNowCount }) })}>Dọn ngay</button>
        </div>
      </form>
    </>}
    {confirmation && <ConfirmDialog title={confirmation.type === 'save' ? 'Áp dụng thời hạn mới?' : 'Dọn ngay bây giờ?'} confirmLabel={confirmation.type === 'save' ? 'Áp dụng' : 'Dọn ngay'} busy={busy} error={error} onClose={() => { setConfirmation(null); setError('') }} onConfirm={confirm}>
      {confirmation.type === 'save' ? `${confirmation.dueNow} tệp sẽ đến lúc cất đi ngay. ${confirmation.dueSoon} tệp sẽ hiện trong mục Sắp cất đi. Chưa tệp nào bị cất cho tới lần dọn tiếp theo (mỗi đêm, hoặc khi bấm Dọn ngay).` : `${confirmation.count} tệp đã đến lúc sẽ được cất đi. Bạn lấy lại được trong mục Đã cất đi.`}
      {confirmation.type === 'run' && settings?.mode === 'DRY_RUN' && <p>Đang chạy thử: hệ thống chỉ đánh dấu, chưa cất tệp nào.</p>}
    </ConfirmDialog>}
    {view}
  </section>
}
