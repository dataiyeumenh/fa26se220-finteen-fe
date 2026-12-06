import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { Plans } from '/src/features/workspace/Overview.jsx'
import { auth } from '/src/api/auth.api.js'
import { workspaceApi } from '/src/features/workspace/api/workspaceApi.js'
import '/src/index.css'
import '/src/features/workspace/workspace.css'
import '/src/features/workspace/workspace-design-system.css'

const root = createRoot(document.getElementById('root'))
let snapshot
auth.getSnapshot = () => snapshot
auth.ensureEntitlements = async () => []
workspaceApi.getQuota = async () => []
workspaceApi.listPayments = async () => []
workspaceApi.listPlans = async () => [
  { kind: 'PARENT', price: 99000, addonPrice: 10000, addonSlots: 2 },
  { kind: 'TEACHER', price: 199000, addonPrice: 10000, addonSlots: 20 },
]
const wait = () => new Promise(resolve => setTimeout(resolve, 40))
const assert = (value, message) => { if (!value) throw new Error(message) }
const until = async check => { for (let i = 0; i < 150; i++) { if (check()) return; await wait() } throw new Error('Pack controls did not render') }
const setInput = (input, value) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const results = []
try {
  for (const [role, kind, otherKind] of [['parent', 'PARENT', 'TEACHER'], ['teacher', 'TEACHER', 'PARENT']]) {
    root.render(<div />); await wait()
    snapshot = { actor: { id: 'quantity-test', name: 'Test', role, plans: ['parent', 'teacher'] }, entitlements: [] }
    root.render(<MemoryRouter><div className="ws" data-ws-page="packages" data-role={role} style={{ display: 'block', padding: 24 }}><Plans /></div></MemoryRouter>)
    await until(() => document.getElementById(`pack-quantity-${kind}`))
    assert(!document.getElementById(`pack-quantity-${otherKind}`), 'Wrong workspace pack is visible')
    const input = document.getElementById(`pack-quantity-${kind}`)
    const minus = document.querySelector('[aria-label="Giảm số pack"]')
    const plus = document.querySelector('[aria-label="Tăng số pack"]')
    assert(input.value === '1' && minus.disabled, 'Minimum quantity is not enforced')
    plus.click(); await wait()
    assert(input.value === '2' && !minus.disabled, 'Increment failed')
    assert(document.querySelector('.ws-addon-pack-summary').textContent.includes('20.000'), 'Total did not update')
    minus.click(); await wait()
    assert(input.value === '1' && minus.disabled, 'Decrement failed')
    setInput(input, '1000'); await wait()
    assert(plus.disabled, 'Maximum quantity is not enforced')
    setInput(input, ''); await wait(); input.focus(); input.blur(); await wait()
    assert(input.value === '1', 'Empty quantity did not normalize')
    results.push(`${role}: renders with real plan rows, filters workspace, +/- updates total, enforces 1–1000 and accepts direct input`)
  }
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'PASS', results })
} catch (error) {
  document.body.insertAdjacentHTML('beforeend', '<pre id="production-result"></pre>')
  document.getElementById('production-result').textContent = JSON.stringify({ status: 'FAIL', error: error.message, results })
}
