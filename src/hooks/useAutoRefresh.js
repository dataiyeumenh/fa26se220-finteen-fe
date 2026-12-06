import { useEffect, useRef } from 'react'
import { startAutoRefresh } from '../lib/autoRefresh.js'

export function useAutoRefresh(refresh, { enabled = true, interval = 30000, scope = '' } = {}) {
  const latest = useRef(refresh)
  useEffect(() => { latest.current = refresh }, [refresh])
  useEffect(() => {
    if (!enabled) return
    return startAutoRefresh(context => latest.current(context), { interval })
  }, [enabled, interval, scope])
}
