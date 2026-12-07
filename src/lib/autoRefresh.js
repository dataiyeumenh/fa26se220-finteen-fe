// Background reads only: never reload the browser or repeat a mutation.
export function startAutoRefresh(refresh, {
  interval = 30000,
  window: targetWindow = window,
  document: targetDocument = document,
  navigator: targetNavigator = navigator,
  now = Date.now,
} = {}) {
  let active = true
  let pending = false
  let lastStarted = -Infinity
  const update = async () => {
    if (!active || pending || targetDocument.visibilityState === 'hidden' || targetNavigator.onLine === false) return
    // Leave an author's draft and an in-progress form alone.
    if (targetDocument.querySelector('.studio-workspace-editing, [data-auto-refresh-pause], [role="dialog"] form, [role="alertdialog"] form')) return
    if (targetDocument.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return
    if (now() - lastStarted < 1000) return
    lastStarted = now()
    pending = true
    try { await refresh({ isCurrent: () => active }) }
    catch { /* Keep the last successful data; retry on the next cycle. */ }
    finally { pending = false }
  }
  const timer = targetWindow.setInterval(update, interval)
  targetWindow.addEventListener('focus', update)
  targetWindow.addEventListener('online', update)
  targetDocument.addEventListener('visibilitychange', update)
  return () => {
    active = false
    targetWindow.clearInterval(timer)
    targetWindow.removeEventListener('focus', update)
    targetWindow.removeEventListener('online', update)
    targetDocument.removeEventListener('visibilitychange', update)
  }
}
