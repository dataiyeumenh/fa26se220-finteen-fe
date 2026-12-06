import { studioApi } from './studioClient.js'

export const createArchiveApi = (client) => ({
  getArchiveSummary: () => client.get('/api/studio/archive/summary'),
  listDueSoon: () => client.get('/api/studio/archive/due-soon'),
  listArchived: () => client.get('/api/studio/archive/archived'),
  keepItem: id => client.post(`/api/studio/archive/${encodeURIComponent(id)}/keep`),
  restoreItem: id => client.post(`/api/studio/archive/${encodeURIComponent(id)}/restore`),
  runArchiveNow: () => client.post('/api/studio/archive/run'),
})
export const { getArchiveSummary, listDueSoon, listArchived, keepItem, restoreItem, runArchiveNow } = createArchiveApi(studioApi)
