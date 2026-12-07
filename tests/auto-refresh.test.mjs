import test from 'node:test'
import assert from 'node:assert/strict'
import { startAutoRefresh } from '../src/lib/autoRefresh.js'

function fixture(refresh) {
  const events = () => ({ callbacks: new Map(), addEventListener(name, fn) { this.callbacks.set(name, fn) }, removeEventListener(name) { this.callbacks.delete(name) } })
  let timer, cleared = false, time = 0
  const targetWindow = { ...events(), setInterval(fn, interval) { assert.equal(interval, 30000); timer = fn; return 1 }, clearInterval() { cleared = true } }
  const targetDocument = { ...events(), visibilityState: 'visible', blocked: false, activeElement: { matches: () => false }, querySelector() { return this.blocked } }
  const targetNavigator = { onLine: true }
  const stop = startAutoRefresh(refresh, { window: targetWindow, document: targetDocument, navigator: targetNavigator, now: () => time })
  return { targetWindow, targetDocument, targetNavigator, stop, tick: () => { time += 30000; return timer() }, advance: () => { time += 1000 }, cleared: () => cleared }
}

test('background reads run every 30 seconds without an immediate duplicate initial load', async () => {
  let reads = 0
  const f = fixture(async () => { reads++ })
  assert.equal(reads, 0)
  await f.tick(); await f.tick()
  assert.equal(reads, 2)
  f.stop()
})

test('hidden/offline tabs wait, and focus/visibility/online resume reads', async () => {
  let reads = 0
  const f = fixture(async () => { reads++ })
  f.targetDocument.visibilityState = 'hidden'; await f.tick()
  f.targetDocument.visibilityState = 'visible'; f.targetNavigator.onLine = false; await f.tick()
  assert.equal(reads, 0)
  f.targetNavigator.onLine = true
  await f.targetWindow.callbacks.get('online')()
  f.advance(); await f.targetDocument.callbacks.get('visibilitychange')()
  f.advance(); await f.targetWindow.callbacks.get('focus')()
  assert.equal(reads, 3)
  f.stop()
})

test('typing, forms and chapter drafts pause automatic reads', async () => {
  let reads = 0
  const f = fixture(async () => { reads++ })
  f.targetDocument.blocked = true; await f.tick()
  f.targetDocument.blocked = false; f.targetDocument.activeElement.matches = () => true; await f.tick()
  assert.equal(reads, 0)
  f.targetDocument.activeElement.matches = () => false; await f.tick()
  assert.equal(reads, 1)
  f.stop()
})

test('overlapping ticks and simultaneous focus events share one read', async () => {
  let reads = 0, finish
  const f = fixture(() => { reads++; return new Promise(resolve => { finish = resolve }) })
  const pending = f.tick()
  await f.tick(); await f.targetWindow.callbacks.get('focus')()
  assert.equal(reads, 1)
  finish(); await pending
  const next = f.targetDocument.callbacks.get('visibilitychange')()
  // The previous tick advanced time, so one new read can start now.
  assert.equal(reads, 2)
  finish(); await next; f.stop()
})

test('transient errors retry later without an unhandled rejection', async () => {
  let reads = 0
  const f = fixture(async () => { if (++reads === 1) throw new Error('offline') })
  await f.tick(); await f.tick()
  assert.equal(reads, 2)
  f.stop()
})

test('cleanup removes timers/listeners and invalidates a late response', async () => {
  let finish, current
  const f = fixture(({ isCurrent }) => { current = isCurrent; return new Promise(resolve => { finish = resolve }) })
  const pending = f.tick()
  assert.equal(current(), true)
  f.stop()
  assert.equal(current(), false)
  assert.equal(f.cleared(), true)
  assert.equal(f.targetWindow.callbacks.size, 0)
  assert.equal(f.targetDocument.callbacks.size, 0)
  finish(); await pending
})
