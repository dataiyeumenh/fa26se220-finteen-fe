import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import StudioWorkspace from '/src/features/internal/StudioWorkspace.jsx'
import ArchiveSettingsTab from '/src/pages/Admin/Dashboard/components/ArchiveSettingsTab.jsx'
import { auth } from '/src/api/auth.api.js'
import { studioApi } from '/src/features/studio/studioClient.js'
import { adminDashboardApi } from '/src/pages/Admin/Dashboard/api/adminDashboardApi.js'
import { useStudioAction } from '/src/features/studio/useStudioResource.js'
import { useToast } from '/src/features/studio/useToast.jsx'
import '/src/index.css'
import '/src/pages/Admin/Dashboard/styles/admin.css'
import '/src/pages/Admin/Dashboard/styles/admin-modern.css'

const root = createRoot(document.getElementById('root'))
const actor = { id: 'qa', roles: ['ADMIN'], name: 'Kiểm thử tại máy', email: 'qa@example.test' }
auth.getSnapshot = () => ({ actor })
const image = '/images/c1/scene/c1_cutscene_reading_manga.webp'
const defaults = { imageDays: 15, audioDays: 15, releaseDays: 14, warnAssetDays: 7, warnReleaseDays: 3, keepReleases: 4 }
let settings, due, archived, summary, writes, conflict, archivedReads
const results = []
const wait = () => new Promise(resolve => setTimeout(resolve, 40))
const assert = (condition, label) => { if (!condition) throw new Error(label) }
const button = (label, scope = document) => [...scope.querySelectorAll('button')].find(el => el.textContent.trim() === label)
const text = () => document.body.textContent
async function until(check, label) { for (let i = 0; i < 150; i++) { if (check()) return; await wait() } throw new Error(`Timed out: ${label}`) }
function reset() {
  settings = { mode: 'DRY_RUN', values: { ...defaults }, defaults, belowDefault: false, updatedAt: null }
  summary = { enabled: true, dueSoonCount: 3, dueNowCount: 1, archivedCount: 2, countdownDays: { IMAGE: 15, AUDIO: 15, RELEASE: 14 } }
  due = ['IMAGE', 'AUDIO', 'RELEASE'].map((kind, i) => ({ id: String(i), kind, label: ['Ảnh sân nhà', 'Giọng đọc dành cho chương học về tiết kiệm và chi tiêu', '1.2.0'][i], uploadedByName: i === 0 ? 'Người soạn' : null, dueAt: i === 0 ? '2026-12-10T06:10:00Z' : null, thumbUrl: kind === 'IMAGE' ? image : null, state: 'COUNTING', daysLeft: i, url: null }))
  archived = [{ ...due[0], state: 'ARCHIVED' }, { ...due[2], state: 'ARCHIVING' }]
  writes = []; conflict = false; archivedReads = 0
}
reset()
studioApi.get = async path => {
  if (path.endsWith('/summary')) return { ...summary }
  if (path.endsWith('/due-soon')) return [...due]
  if (path.endsWith('/archived')) { archivedReads++; return [...archived] }
  if (path === '/api/studio/assets?kind=IMAGE') return [{ ...due[0], archiveDaysLeft: 0, status: 'ORPHAN', registered: true, url: image }]
  if (path.startsWith('/api/studio/assets')) return [{ ...due[0], archiveDaysLeft: 0, status: 'ORPHAN', registered: true, url: image }]
  if (path === '/api/studio/chapters') return []
  throw new Error(`Unexpected GET ${path}`)
}
studioApi.post = async path => {
  writes.push(path)
  if (path.endsWith('/keep')) {
    if (conflict) throw Object.assign(new Error('Đổi trạng thái'), { code: 6013 })
    const item = due.find(item => path.includes(`/${item.id}/`))
    due = due.filter(row => row.id !== item.id); summary.dueSoonCount--
    return { ...item, daysLeft: 15 }
  }
  if (path.endsWith('/restore')) { archived = archived.map(item => item.state === 'ARCHIVED' ? { ...item, state: 'RESTORING' } : item); return archived[0] }
  if (path.endsWith('/run')) return { aborted: false, scannedFiles: 3 }
  throw new Error(`Unexpected POST ${path}`)
}
adminDashboardApi.getArchiveSettings = async () => structuredClone(settings)
adminDashboardApi.previewArchiveSettings = async body => { writes.push({ preview: body }); return { dueNow: 5, dueSoon: 12 } }
adminDashboardApi.saveArchiveSettings = async body => {
  writes.push({ save: body }); settings.values = Object.fromEntries(Object.keys(defaults).map(key => [key, body[key] ?? defaults[key]]))
  settings.belowDefault = Object.keys(defaults).some(key => settings.values[key] < defaults[key]); return structuredClone(settings)
}
const realInterval = window.setInterval
let poll
const refreshCallbacks = []
window.setInterval = (fn, delay, ...args) => { if (delay === 30000) { refreshCallbacks.push(fn); poll = () => refreshCallbacks.forEach(update => void update()) } return realInterval(fn, delay, ...args) }
async function mount(screen = 'due') {
  root.render(<div />); await wait()
  const content = screen === 'admin' ? <div className="admin-shell"><main className="admin-main"><div className="admin-content"><ArchiveSettingsTab /></div></main></div> : <StudioWorkspace actor={actor} />
  const route = screen === 'assets' ? '/internal/assets' : `/internal/archive${screen === 'archived' ? '?tab=archived' : ''}`
  root.render(<RouterProvider router={createMemoryRouter([{ path: '*', element: content }], { initialEntries: [route] })} />)
  await until(() => screen === 'admin' ? button('Lưu') : document.querySelector('.sp-archive-card') || text().includes('Chưa có tệp') || document.querySelector('.sp-asset'), 'mount '+screen)
}
// eslint-disable-next-line react-refresh/only-export-components
function ConflictCheck() {
  const { notify, view } = useToast()
  const { run, error } = useStudioAction(notify)
  return <><button onClick={() => void run(() => Promise.reject(Object.assign(new Error('Tệp này đã được cất đi. Hãy Lấy lại ở mục Đã cất đi rồi dùng tiếp.'), { code: 6011 })), 'Saved')}>Lưu giả lập</button><div>{error}</div>{view}</>
}
window.archiveQA = { mount, reset }
try {
  await mount()
  assert(document.querySelectorAll('.sp-archive-card').length === 3 && text().includes('Hôm nay') && text().includes('Còn 2 ngày'), 'Three kinds and countdown labels')
  await document.fonts.ready
  const cards = [...document.querySelectorAll('.sp-archive-card')]
  const firstRow = cards.filter(card => Math.abs(card.getBoundingClientRect().top - cards[0].getBoundingClientRect().top) < 1)
  for (const selector of ['h2', '.sp-archive-uploader', '.sp-archive-status', '.sp-archive-date', '.sp-archive-actions']) {
    const positions = firstRow.map(card => card.querySelector(selector).getBoundingClientRect().top)
    assert(Math.max(...positions) - Math.min(...positions) < 1, `Card fields are not aligned: ${selector}`)
  }
  assert(text().includes('Người tải lên: Không có') && text().includes('Đến hạn: Không có'), 'Missing metadata placeholders')
  results.push('Card fields align with short/long titles and missing uploader/date values')
  assert(document.querySelector('.sp-nav-count').textContent === '3', 'Badge count')
  button('Giữ lại').click(); await until(() => document.querySelectorAll('.sp-archive-card').length === 2, 'Keep removes item')
  assert(document.querySelector('.sp-nav-count').textContent === '2', 'Keep refreshes badge')
  conflict = true; button('Giữ lại').click(); await until(() => text().includes('Mục này đã đổi trạng thái'), 'Conflict message')
  results.push('Three kinds, countdown, keep, badge refresh and 6013 recovery')
  await mount('archived'); button('Lấy lại').click(); await until(() => text().includes('Đang lấy lại…'), 'Restoring')
  assert(!button('Lấy lại'), 'No repeat restore button')
  await until(() => poll, '30-second polling registered')
  const reads = archivedReads; archived = []; poll(); await until(() => text().includes('Chưa có tệp đã cất đi'), 'Restored item leaves tab')
  assert(archivedReads > reads, 'Polling reloads')
  results.push('Restore changes state, disables action and polling removes restored items')
  reset(); summary.enabled = false; await mount('archived')
  assert(!button('Sắp cất đi') && !document.querySelector('.sp-nav-count') && document.querySelector('nav a[href="/internal/archive?tab=archived"]'), 'Disabled feature retains archived access')
  results.push('Disabled feature hides countdown menu and badge, retains archived access')
  reset(); await mount('admin')
  const input = document.querySelector('input[type="number"]')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '0'); input.dispatchEvent(new Event('input', { bubbles: true }))
  await wait(); button('Lưu').click(); await until(() => button('Áp dụng'), 'Preview modal')
  assert(writes.length === 1 && writes[0].preview.imageDays === 0 && text().includes('5 tệp') && text().includes('12 tệp'), 'Preview before save with current body')
  button('Huỷ').click(); await wait(); assert(!writes.some(item => item.save), 'Cancel does not save')
  button('Lưu').click(); await until(() => button('Áp dụng'), 'Preview again'); button('Áp dụng').click()
  await until(() => document.querySelector('.archive-settings-warning'), 'Saved warning')
  button('Về mặc định').click(); await until(() => !document.querySelector('.archive-settings-warning'), 'Reset warning')
  assert(Object.keys(writes.at(-1).save).length === 0, 'Reset sends empty body')
  button('Dọn ngay').click(); await until(() => document.querySelector('[role="dialog"]'), 'Run confirmation')
  assert(text().includes('1 tệp đã đến lúc') && text().includes('Đang chạy thử'), 'Run uses dueNow count and dry-run copy')
  button('Dọn ngay', document.querySelector('[role="dialog"]')).click(); await until(() => writes.includes('/api/studio/archive/run'), 'Run confirmed')
  results.push('Six settings fields, preview, cancel, apply, below-default warning, reset and run confirmation')
  root.render(<RouterProvider router={createMemoryRouter([{ path: '*', element: <ConflictCheck /> }])} />)
  await until(() => button('Lưu giả lập'), 'Conflict check'); button('Lưu giả lập').click(); await until(() => document.querySelector('a[href="/internal/archive?tab=archived"]'), 'Conflict link')
  results.push('6011 preserves backend message and links directly to archived tab')
  reset(); await mount('assets'); assert(text().includes('Hôm nay'), 'Asset countdown label')
  results.push('Asset cards show countdown')
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'PASS', results })
} catch (error) {
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'FAIL', error: error.message, results })
}
