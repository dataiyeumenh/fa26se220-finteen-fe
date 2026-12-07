import { createRoot } from 'react-dom/client'
import { useCallback, useEffect, useState } from 'react'
import useParentDashboard from '/src/pages/Parent/Dashboard/hooks/useParentDashboard.js'
import useTeacherDashboard from '/src/pages/Teacher/Dashboard/hooks/useTeacherDashboard.js'
import useParentReports from '/src/pages/Parent/Reports/hooks/useParentReports.js'
import useTeacherReports from '/src/pages/Teacher/Reports/hooks/useTeacherReports.js'
import useParentLearners from '/src/pages/Parent/Learners/hooks/useParentLearners.js'
import useTeacherGroups from '/src/pages/Teacher/Groups/hooks/useTeacherGroups.js'
import useLearnerReport from '/src/pages/LearnerReport/hooks/useLearnerReport.js'
import useTeacherQuizzes from '/src/pages/Teacher/Quiz/hooks/useTeacherQuizzes.js'
import { useKidQuizzes } from '/src/pages/Kid/Quiz/hooks/useKidQuizzes.js'
import { useStudioResource } from '/src/features/studio/useStudioResource.js'
import { parentDashboardApi } from '/src/pages/Parent/Dashboard/api/parentDashboardApi.js'
import { teacherDashboardApi } from '/src/pages/Teacher/Dashboard/api/teacherDashboardApi.js'
import { parentReportsApi } from '/src/pages/Parent/Reports/api/parentReportsApi.js'
import { teacherReportsApi } from '/src/pages/Teacher/Reports/api/teacherReportsApi.js'
import { parentLearnersApi } from '/src/pages/Parent/Learners/api/parentLearnersApi.js'
import { teacherGroupsApi } from '/src/pages/Teacher/Groups/api/teacherGroupsApi.js'
import { learnerReportApi } from '/src/pages/LearnerReport/api/learnerReportApi.js'
import { teacherQuizApi } from '/src/pages/Teacher/Quiz/api/teacherQuizApi.js'
import { kidQuizApi } from '/src/pages/Kid/Quiz/api/kidQuizApi.js'

const timers = new Map()
const realInterval = window.setInterval, realClear = window.clearInterval
let timerId = -1, time = Date.now(), visibility = 'visible', online = true
window.setInterval = (fn, delay, ...args) => { if (delay === 30000) { const id = timerId--; timers.set(id, fn); return id } return realInterval(fn, delay, ...args) }
window.clearInterval = id => { if (timers.has(id)) timers.delete(id); else realClear(id) }
Date.now = () => time
Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online })
const wait = () => new Promise(resolve => setTimeout(resolve, 40))
const until = async (check, label) => { for (let i = 0; i < 200; i++) { if (check()) return; await wait() } throw new Error(`Timed out: ${label}`) }
const assert = (value, message) => { if (!value) throw new Error(message) }
const advance = async () => { time += 30000; await Promise.all([...timers.values()].map(fn => fn())); await wait() }
const backend = { n: 1, fail: false, reads: 0 }
const family = { id: 'family', name: 'Gia đình', context: 'FAMILY' }
const classroom = { id: 'class', name: 'Lớp học', context: 'CLASS' }
const read = value => async () => { backend.reads++; if (backend.fail) throw new Error('Mất kết nối tạm thời'); return typeof value === 'function' ? value() : value }
const legacy = group => ({ group, summary: { count: backend.n, learners: backend.n, quizAssigned: backend.n, quizSubmitted: backend.n, averageScore: 80 }, rows: [{ slotId: 'kid', completedChapters: backend.n }] })
for (const [api, group] of [[parentDashboardApi, family], [teacherDashboardApi, classroom], [parentReportsApi, family], [teacherReportsApi, classroom], [parentLearnersApi, family], [teacherGroupsApi, classroom]]) {
  api.listGroups = read([group]); api.getQuota = read([]); api.getGroupReport = read(() => legacy(group))
}
teacherDashboardApi.listQuizzes = read(() => Array.from({ length: backend.n }, (_, id) => ({ id })))
parentReportsApi.getCourseReport = read(() => ({ count: backend.n }))
teacherReportsApi.getCourseReport = read(() => ({ count: backend.n, chapters: [] }))
for (const api of [parentLearnersApi, teacherGroupsApi]) {
  api.listGroupSlots = read(() => Array.from({ length: backend.n }, (_, id) => ({ id, status: 'ACTIVE' })))
  api.groupCapacity = read(() => ({ free: 10 - backend.n }))
}
learnerReportApi.getSlotReport = read(() => ({ count: backend.n, chapters: [{ summary: { status: 'READY', text: `Báo cáo ${backend.n}` } }] }))
teacherQuizApi.listGroups = read([classroom])
teacherQuizApi.listQuizzes = read(() => Array.from({ length: backend.n }, (_, id) => ({ id })))
kidQuizApi.listLearnerQuizzes = read(() => ({ pending: Array.from({ length: backend.n }, (_, id) => ({ id })), completed: [] }))
let deferNext = false, resolveStudio, observed = [], watchLoading = false
// eslint-disable-next-line react-refresh/only-export-components
function Harness() {
  const p = useParentDashboard(), t = useTeacherDashboard(), pr = useParentReports(), tr = useTeacherReports()
  const pl = useParentLearners(), tg = useTeacherGroups(), report = useLearnerReport('kid')
  const quizzes = useTeacherQuizzes(), kidQuizzes = useKidQuizzes()
  const [filter, setFilter] = useState(0)
  const loader = useCallback(async () => {
    if (deferNext) { deferNext = false; return new Promise(resolve => { resolveStudio = resolve }) }
    if (backend.fail) throw new Error('Tạm thời chưa tải được')
    return { count: backend.n, filter }
  }, [filter])
  const studio = useStudioResource(loader)
  const data = { parent: p.dashboard?.report?.summary.count, teacher: t.dashboard?.studentCount,
    parentReport: pr.report?.rows?.[0]?.completedChapters, teacherReport: tr.courseReport?.count,
    learners: pl.slots.length, students: tg.slots.length, readyReport: report.report?.count,
    quizzes: quizzes.quizzes.length, kidQuizzes: kidQuizzes.pending.length, studio: studio.data?.count, filter: studio.data?.filter }
  const loading = p.loading || t.loading || pr.loading || tr.loading || pl.loading || tg.loading || report.loading || quizzes.loading || kidQuizzes.loading || studio.loading
  useEffect(() => { if (watchLoading) observed.push(loading) }, [loading])
  return <><output id="data">{JSON.stringify(data)}</output><output id="loading">{String(loading)}</output>
    <input id="draft" defaultValue="Nội dung chưa lưu" /><button id="filter" onClick={() => setFilter(n => n + 1)}>Đổi bộ lọc</button></>
}
const root = createRoot(document.getElementById('root'))
const data = () => JSON.parse(document.querySelector('#data')?.textContent || '{}')
const allEqual = n => Object.keys(data()).length === 11 && Object.entries(data()).filter(([key]) => key !== 'filter').every(([, value]) => value === n)
const results = []
try {
  root.render(<Harness />)
  await until(() => document.querySelector('#loading')?.textContent === 'false' && allEqual(1), 'initial data')
  backend.n = 2; watchLoading = true; await advance()
  await until(() => allEqual(2), 'new backend data without F5')
  assert(!observed.includes(true), 'Background refresh replaced visible content with loading')
  assert(document.getElementById('draft').value === 'Nội dung chưa lưu', 'Draft was reset')
  results.push('Parent/teacher dashboards, reports, learners/classes, READY learner report, quizzes and Studio update without reload or loading flash')
  document.getElementById('draft').focus(); backend.n = 3; const before = backend.reads; await advance()
  assert(allEqual(2) && backend.reads === before, 'Typing did not pause refresh')
  document.getElementById('draft').blur()
  document.body.insertAdjacentHTML('beforeend', '<div id="modal" role="dialog"><form><input value="Đang nhập" /></form></div>')
  await advance(); assert(allEqual(2) && backend.reads === before, 'Open form did not pause refresh')
  document.getElementById('modal').remove(); time += 1000; window.dispatchEvent(new Event('focus'))
  await until(() => allEqual(3), 'focus refresh')
  results.push('Focused inputs and open forms preserve edits; focus refresh resumes afterward')
  visibility = 'hidden'; backend.n = 4; await advance(); assert(allEqual(3), 'Hidden tab fetched new data')
  visibility = 'visible'; document.dispatchEvent(new Event('visibilitychange')); await until(() => allEqual(4), 'visible again')
  online = false; backend.n = 5; await advance(); assert(allEqual(4), 'Offline refresh changed data')
  online = true; window.dispatchEvent(new Event('online')); await until(() => allEqual(5), 'online again')
  results.push('Hidden/offline tabs pause; becoming visible and reconnecting fetch current data')
  backend.fail = true; backend.n = 6; await advance(); assert(allEqual(5), 'Temporary failure erased last successful data')
  backend.fail = false; await advance(); await until(() => allEqual(6), 'retry success')
  results.push('Temporary errors retain successful data and the next cycle recovers')
  deferNext = true; const pending = advance(); await until(() => resolveStudio, 'delayed Studio read')
  document.getElementById('filter').click(); await until(() => data().filter === 1, 'new filter')
  resolveStudio({ count: 999, filter: 0 }); await pending
  assert(data().filter === 1 && data().studio === 6, 'Old filter response overwrote current data')
  results.push('Late responses cannot overwrite a new Studio filter')
  root.render(<div />); await wait(); assert(timers.size === 0, 'Timers leaked after unmount')
  results.push('Unmount removes all background timers')
  const { getCurrentRelease } = await import('/src/api/content.api.js')
  const realFetch = window.fetch
  let releaseReads = 0, version = '1.0.0'
  try {
    window.fetch = async url => {
      assert(String(url).endsWith('/api/content/current'), 'Unexpected content read')
      releaseReads++
      return { ok: true, json: async () => ({ code: 0, result: { version, chapters: [] } }) }
    }
    assert((await getCurrentRelease({ force: true })).version === '1.0.0', 'Initial release read')
    await getCurrentRelease(); assert(releaseReads === 1, 'Cached release was not reused')
    version = '2.0.0'
    const next = await Promise.all([getCurrentRelease({ force: true }), getCurrentRelease({ force: true })])
    assert(next.every(release => release.version === '2.0.0') && releaseReads === 2, 'Forced release reads did not refresh/deduplicate')
    results.push('Release cache can fetch new backend versions and shares concurrent refresh requests')
  } finally { window.fetch = realFetch }
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'PASS', results })
} catch (error) {
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'FAIL', error: error.message, data: data(), results })
}
