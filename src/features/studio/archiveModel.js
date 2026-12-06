export const archiveDaysLabel = days => days == null ? '' : Number(days) <= 0 ? 'Hôm nay' : `Còn ${days} ngày`
export const isArchiveConflict = error => [6011, 6012].includes(Number(error?.code))
export const ARCHIVED_PATH = '/internal/archive?tab=archived'

export const ARCHIVE_FIELDS = [
  ['imageDays', 'Ảnh không còn dùng được giữ thêm', 'ngày rồi cất đi', 0, 365, 'ảnh'],
  ['audioDays', 'Giọng đọc không còn dùng được giữ thêm', 'ngày rồi cất đi', 0, 365, 'giọng đọc'],
  ['releaseDays', 'Bản phát hành cũ được giữ thêm', 'ngày rồi cất đi', 0, 365, 'bản phát hành'],
  ['warnAssetDays', 'Báo trước (ảnh, giọng đọc)', 'ngày trong mục Sắp cất đi', 0, 60, 'báo trước ảnh, giọng đọc'],
  ['warnReleaseDays', 'Báo trước (bản phát hành)', 'ngày', 0, 60, 'báo trước bản phát hành'],
  ['keepReleases', 'Luôn giữ', 'bản phát hành mới nhất', 1, 20, 'số bản luôn giữ'],
]

export function archiveSettingsBody(values) {
  return Object.fromEntries(ARCHIVE_FIELDS.map(([key, , , min, max]) => {
    const raw = values[key]
    if (raw == null || raw === '') return [key, null]
    const value = Number(raw)
    if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${key}: từ ${min} đến ${max}, chỉ nhập số nguyên.`)
    return [key, value]
  }))
}
