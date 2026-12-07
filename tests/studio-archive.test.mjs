import test from 'node:test'
import assert from 'node:assert/strict'
import { createArchiveApi } from '../src/features/studio/archiveApi.js'
import { archiveDaysLabel, archiveSettingsBody, isArchiveConflict } from '../src/features/studio/archiveModel.js'
import { createAdminDashboardApi } from '../src/pages/Admin/Dashboard/api/adminDashboardApi.js'
import { formatError } from '../src/features/studio/studioClient.js'

test('archive labels distinguish no countdown, today and remaining days', () => {
  assert.equal(archiveDaysLabel(null), '')
  assert.equal(archiveDaysLabel(undefined), '')
  assert.equal(archiveDaysLabel(0), 'Hôm nay')
  assert.equal(archiveDaysLabel(7), 'Còn 7 ngày')
})

test('settings accept independent ranges and default empty fields without cross-validation', () => {
  const values = { imageDays: '0', audioDays: '365', releaseDays: '14', warnAssetDays: '60', warnReleaseDays: '', keepReleases: '20' }
  assert.deepEqual(archiveSettingsBody(values), { imageDays: 0, audioDays: 365, releaseDays: 14, warnAssetDays: 60, warnReleaseDays: null, keepReleases: 20 })
  for (const [key, value] of [['imageDays', -1], ['audioDays', 366], ['warnAssetDays', 61], ['keepReleases', 0], ['releaseDays', 1.5], ['releaseDays', 'x']]) {
    assert.throws(() => archiveSettingsBody({ ...values, [key]: value }), new RegExp(key))
  }
})

test('archive APIs encode IDs and admin settings use the account client', async () => {
  const calls = []
  const client = { get: path => calls.push(['GET', path]), post: path => calls.push(['POST', path]) }
  const api = createArchiveApi(client)
  api.getArchiveSummary(); api.listDueSoon(); api.listArchived(); api.keepItem('a/b'); api.restoreItem('a/b'); api.runArchiveNow()
  assert.deepEqual(calls, [
    ['GET', '/api/studio/archive/summary'], ['GET', '/api/studio/archive/due-soon'], ['GET', '/api/studio/archive/archived'],
    ['POST', '/api/studio/archive/a%2Fb/keep'], ['POST', '/api/studio/archive/a%2Fb/restore'], ['POST', '/api/studio/archive/run'],
  ])
  const adminCalls = []
  const admin = createAdminDashboardApi({ accountRequest: (...args) => adminCalls.push(args) })
  admin.getArchiveSettings(); admin.previewArchiveSettings({ imageDays: 0 }); admin.saveArchiveSettings({})
  assert.deepEqual(adminCalls, [
    ['/api/admin/archive-settings'], ['/api/admin/archive-settings/preview', { method: 'POST', body: { imageDays: 0 } }],
    ['/api/admin/archive-settings', { method: 'PUT', body: {} }],
  ])
})

test('archive conflicts retain server wording and identify recoverable errors', () => {
  for (const code of [6011, 6012]) {
    const message = 'Tệp này đã được cất đi. Hãy Lấy lại ở mục Đã cất đi rồi dùng tiếp.'
    assert.equal(formatError({ code, message }), message)
    assert.equal(isArchiveConflict({ code }), true)
  }
  assert.equal(isArchiveConflict({ code: 6013 }), false)
  assert.equal(formatError({ code: 6013 }), 'Mục này đã đổi trạng thái, tải lại danh sách.')
  assert.equal(formatError({ code: 6014 }), 'Tính năng đang tắt.')
})
