import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, Music, Package, RefreshCw } from 'lucide-react'
import { listDueSoon, listArchived, keepItem, restoreItem } from './archiveApi.js'
import { archiveDaysLabel } from './archiveModel.js'
import { fmtTime } from './studioClient.js'
import { useStudioAction, useStudioResource } from './useStudioResource'
import { Btn, PageHeader, StateBox } from './ui'
import Pagination from './Pagination'
import './archive.css'

export default function ArchivePage({ notify, archiveSummary, refreshArchive }) {
  const [params, setParams] = useSearchParams()
  const archived = params.get('tab') === 'archived' || archiveSummary?.enabled === false
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(24)
  const loader = useCallback(() => archived ? listArchived() : listDueSoon(), [archived])
  const query = useStudioResource(loader)
  const reloadList = query.reload
  const { busy, run } = useStudioAction(notify)
  const rows = Array.isArray(query.data) ? query.data : []
  const restoring = rows.some(item => ['RESTORING', 'ARCHIVING'].includes(item.state))
  const reload = useCallback(() => { reloadList(); refreshArchive() }, [reloadList, refreshArchive])
  useEffect(() => {
    if (!restoring) return
    const timer = setInterval(reload, 30000)
    return () => clearInterval(timer)
  }, [restoring, reload])
  const activePage = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1))
  const act = async item => {
    await run(() => archived ? restoreItem(item.id) : keepItem(item.id), archived ? 'Đã yêu cầu lấy lại.' : 'Đã giữ lại.')
    // Re-fetch the authoritative list: the current warning window is owned by BE.
    reload()
  }
  return <div className="sp-library-page">
    <PageHeader title={archived ? 'Đã cất đi' : 'Sắp cất đi'} intro="Giữ lại tệp còn cần dùng hoặc lấy lại tệp đã cất đi." actions={<Btn disabled={busy || query.loading} onClick={reload}><RefreshCw size={16} />Làm mới</Btn>} />
    <div className="sp-chips" role="group" aria-label="Danh sách tệp">
      {archiveSummary?.enabled !== false && <button className="sp-chip" aria-pressed={!archived} onClick={() => { setParams({}); setPage(0) }}>Sắp cất đi</button>}
      <button className="sp-chip" aria-pressed={archived} onClick={() => { setParams({ tab: 'archived' }); setPage(0) }}>Đã cất đi</button>
    </div>
    {query.loading ? <StateBox kind="loading">Đang tải danh sách…</StateBox>
      : query.error ? <StateBox kind="error" title="Chưa tải được danh sách" actions={<Btn onClick={reload}>Thử lại</Btn>}>{query.error}</StateBox>
        : !rows.length ? <StateBox title={archived ? 'Chưa có tệp đã cất đi' : 'Chưa có tệp sắp cất đi'}>Danh sách sẽ cập nhật khi có thay đổi.</StateBox>
          : <div className="sp-asset-grid sp-archive-grid">{rows.slice(activePage * size, (activePage + 1) * size).map(item => <article className="sp-archive-card" key={item.id}>
            <div className="sp-asset-img">{item.kind === 'IMAGE' && item.thumbUrl ? <img src={item.thumbUrl} alt={item.label || 'Ảnh'} loading="lazy" /> : item.kind === 'AUDIO' ? <Music className={item.url ? 'sp-archive-audio-icon' : undefined} size={40} aria-label="Giọng đọc" /> : <Package size={40} aria-label="Bản phát hành" />}
              {item.kind === 'AUDIO' && item.url && <audio className="sp-archive-audio-preview" controls preload="none" src={item.url} aria-label={`Nghe thử ${item.label || 'giọng đọc'}`} />}
            </div>
            <div className="sp-archive-body">
              <small>{({ IMAGE: 'Ảnh', AUDIO: 'Giọng đọc', RELEASE: 'Bản phát hành' })[item.kind]}</small>
              <h2 title={item.label || 'Chưa đặt tên'}>{item.label || 'Chưa đặt tên'}</h2>
              <small className="sp-archive-uploader" title={item.uploadedByName || 'Không có'}>Người tải lên: {item.uploadedByName || 'Không có'}</small>
              <strong className="sp-archive-status" role="status">{!archived ? archiveDaysLabel(item.daysLeft) || 'Không có thời hạn' : item.state === 'ARCHIVED' ? 'Đã cất đi' : item.state === 'RESTORING' ? 'Đang lấy lại…' : 'Đang cất…'}</strong>
              <small className="sp-archive-date">{archived ? 'Đã cất đi' : 'Đến hạn'}: {(archived ? item.archivedAt : item.dueAt) ? fmtTime(archived ? item.archivedAt : item.dueAt) : 'Không có'}</small>
              <div className="sp-archive-actions">
                {!archived && item.state === 'COUNTING' && <Btn tone="primary" disabled={busy} title={archiveSummary?.countdownDays?.[item.kind] != null ? `giữ thêm ${archiveSummary.countdownDays[item.kind]} ngày nữa` : undefined} onClick={() => void act(item)}>Giữ lại</Btn>}
                {archived && item.state === 'ARCHIVED' && <Btn tone="primary" disabled={busy} onClick={() => void act(item)}><Archive size={16} />Lấy lại</Btn>}
              </div>
            </div>
          </article>)}</div>}
    {!query.loading && !query.error && rows.length > 0 && <Pagination total={rows.length} page={activePage} size={size} sizes={[24, 48, 96]} onPage={setPage} onSize={value => { setSize(value); setPage(0) }} noun="mục" />}
  </div>
}
