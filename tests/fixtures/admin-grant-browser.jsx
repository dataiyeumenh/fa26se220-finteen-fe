import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import AdminDashboardContent from '/src/pages/Admin/Dashboard/components/AdminDashboardContent.jsx';
import { adminDashboardApi as api } from '/src/pages/Admin/Dashboard/api/adminDashboardApi.js';
import { auth } from '/src/api/auth.api.js';
import '/src/index.css';

// Check layout and focus after transitions; virtual-time headless runs do not
// reliably dispatch CSS animation-end events used by Radix Presence.
const stableLayout = document.createElement('style');
stableLayout.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }';
document.head.append(stableLayout);

const actor = { id: 'admin-test', displayName: 'Admin test', email: 'admin@example.test', roles: ['ADMIN'] };
const snapshot = { actor, loading: false, entitlements: [] };
auth.getSnapshot = () => snapshot;
const accounts = Array.from({ length: 22 }, (_, i) => ({ id: `account-${i}`, displayName: `Người dùng ${i}`, email: `user${i}@example.test`, roles: [], plans: i === 1 ? ['PARENT'] : [] }));
let reads = 0;
let failList = false;
let finishGrant;
const writes = [];
api.getAdminDashboard = async () => ({});
api.listAdminAccounts = async ({ q, page, size }) => {
  reads++;
  if (failList) throw new Error('Không tải được danh sách kiểm thử');
  const matches = accounts.filter(row => `${row.email} ${row.displayName}`.toLowerCase().includes(q.toLowerCase()));
  return { items: matches.slice(page * size, (page + 1) * size).map(row => ({ ...row, plans: [...row.plans] })), totalPages: Math.ceil(matches.length / size), totalElements: matches.length };
};
api.findAdminAccount = async () => { throw new Error('Exact email lookup must not be used'); };
api.grantEntitlement = payload => {
  writes.push({ type: 'plan', ...payload });
  return new Promise(resolve => { finishGrant = () => { accounts.find(row => row.id === payload.accountId).plans.push(payload.kind); resolve({}); }; });
};
api.grantEntitlementPack = async payload => { writes.push({ type: 'pack', ...payload }); return { packs: payload.packs, slots: payload.packs * 2 }; };

const wait = () => new Promise(resolve => setTimeout(resolve, 40));
const assert = (value, message) => { if (!value) throw new Error(message); };
async function until(check, message) { for (let i = 0; i < 150; i++) { if (check()) return; await wait(); } throw new Error(message); }
const button = text => [...document.querySelectorAll('button')].find(node => node.textContent.trim() === text);
const selection = email => document.querySelector(`[aria-label="Cấp gói cho ${email}"]`);
const selected = () => document.querySelector('section[aria-label="Cấp gói cho tài khoản đã chọn"]');
const dialog = () => document.querySelector('[role="dialog"]');
const closeDialog = () => dialog().querySelector(':scope > button').click();
function setField(element, value) {
  const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}
const results = [];
try {
  createRoot(document.getElementById('root')).render(<MemoryRouter><AdminDashboardContent actor={actor}/></MemoryRouter>);
  await until(() => button('Cấp gói'), 'Admin navigation missing');
  button('Cấp gói').click();
  await until(() => selection('user0@example.test'), 'Account list did not load on entry');
  assert(document.querySelectorAll('tbody tr').length === 20, 'Initial page did not show 20 accounts');
  assert(!document.querySelector('.admin-account-search'), 'Exact email search still required');
  assert(!dialog() && !selected(), 'Grant form should not be inline or open before selecting an account');
  results.push('Lists accounts immediately, without exact-email lookup');

  button('Trang sau →').click();
  await until(() => selection('user20@example.test'), 'Pagination did not fetch second page');
  button('← Trang trước').click();
  await until(() => selection('user0@example.test'), 'Pagination did not restore first page');
  const search = document.querySelector('input[placeholder="Tên hoặc email"]');
  setField(search, 'no-such-account');
  await until(() => !document.querySelector('tbody tr') && !button('Đang tải…'), 'Empty search did not settle');
  assert(document.querySelector('input[placeholder="Tên hoặc email"]'), 'Search controls disappeared for empty results');
  button('Xóa bộ lọc').click();
  await until(() => selection('user0@example.test'), 'Clearing empty filter did not restore list');
  results.push('Pagination and empty-search recovery work');

  selection('user0@example.test').focus();
  selection('user0@example.test').click();
  await until(selected, 'Selecting row did not open grant forms');
  await until(() => dialog()?.contains(document.activeElement), 'Focus did not move into the popup');
  assert(dialog().contains(selected()), 'Grant form did not render inside popup');
  await until(() => {
    const bounds = dialog().getBoundingClientRect();
    return bounds.width <= innerWidth && bounds.height <= innerHeight && bounds.left >= -1 && bounds.top >= -1;
  }, 'Popup does not fit the viewport after its opening animation');
  assert(selected().textContent.includes('user0@example.test'), 'Wrong selected account');
  let form = selected().querySelector('form');
  const planChoice = form.querySelector('[role="combobox"]');
  planChoice.focus(); planChoice.click();
  await until(() => form.querySelector('[role="listbox"]'), 'Custom plan dropdown did not open');
  planChoice.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  await wait();
  planChoice.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await until(() => form.querySelector('input[name="kind"]').value === 'TEACHER', 'Keyboard plan selection failed');
  planChoice.click(); await wait();
  planChoice.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await until(() => !form.querySelector('[role="listbox"]'), 'Escape did not close the dropdown');
  assert(dialog(), 'Escape in dropdown closed the entire popup');
  planChoice.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })); await wait();
  planChoice.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await until(() => form.querySelector('input[name="kind"]').value === 'PARENT', 'Plan choice did not reset to Parent');
  setField(form.querySelector('textarea'), 'Hỗ trợ kiểm thử');
  form.requestSubmit();
  await until(() => finishGrant, 'Grant API did not receive submission');
  assert(selection('user1@example.test').disabled, 'Account selection enabled while granting');
  closeDialog(); await wait();
  assert(dialog() && selected(), 'Popup closed while grant was in progress');
  assert(writes[0].accountId === 'account-0' && writes[0].kind === 'PARENT', 'Grant targeted wrong account');
  const beforeRefresh = reads;
  finishGrant();
  await until(() => reads > beforeRefresh && !selection('user1@example.test')?.disabled, 'List did not refresh after grant');
  assert(selected().querySelector('.admin-account-plans').textContent.includes('Phụ huynh'), 'Selected account plan did not update');
  results.push('Plan grant keeps the selected recipient, blocks changes while saving, updates plan and refreshes list');

  form = selected().querySelector('form');
  setField(form.querySelector('textarea'), 'Không được giữ khi đổi người');
  closeDialog();
  await until(() => !dialog(), 'Close button did not dismiss the popup');
  await until(() => document.activeElement === selection('user0@example.test'), 'Focus did not return to the selected account button');
  selection('user1@example.test').focus();
  selection('user1@example.test').click();
  await until(() => selected()?.textContent.includes('user1@example.test'), 'Could not change selected account');
  assert(selected().querySelector('textarea').value === '', 'Previous recipient reason leaked to new recipient');
  form = selected().querySelectorAll('form')[1];
  const minus = selected().querySelector('[aria-label="Giảm số pack"]');
  const plus = selected().querySelector('[aria-label="Tăng số pack"]');
  const quantity = form.querySelector('input[name="packs"]');
  assert(minus.disabled && quantity.value === '1', 'Minimum pack quantity is not enforced');
  plus.click(); await wait();
  assert(quantity.value === '2' && selected().textContent.includes('Thêm 4 chỗ học'), 'Increment or slot summary failed');
  minus.click(); await wait();
  assert(quantity.value === '1', 'Decrement failed');
  setField(quantity, '1000'); await wait();
  assert(plus.disabled, 'Maximum pack quantity is not enforced');
  setField(form.querySelector('input[name="packs"]'), '2');
  setField(form.querySelector('textarea'), 'Bổ sung chỗ học');
  const beforePack = reads;
  form.requestSubmit();
  await until(() => writes.some(write => write.type === 'pack') && reads > beforePack, 'Pack grant did not refresh list');
  assert(writes[1].accountId === 'account-1' && writes[1].packs === 2, 'Pack targeted wrong account or quantity');
  assert(quantity.value === '1', 'Pack quantity did not reset after success');
  results.push('Custom dropdown supports keyboard and Escape; +/- controls enforce 1–1000, update slots and reset after saving');
  results.push('Changing recipient clears the form; pack goes to the newly selected account');
  await until(() => dialog()?.getAttribute('aria-busy') === 'false', 'Pack is still saving');
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await until(() => !dialog(), 'Escape did not close the popup');
  results.push('Grant opens in a viewport-sized dialog, traps focus, blocks closing while saving, closes via X/Escape and restores focus');

  await until(() => button('Tải lại'), 'List still loading');
  failList = true;
  button('Tải lại').click();
  await until(() => document.body.textContent.includes('Không tải được danh sách kiểm thử'), 'List error missing');
  assert(!document.querySelector('tbody tr'), 'Stale selectable rows remained after list failure');
  failList = false;
  button('Tải lại').click();
  await until(() => selection('user0@example.test') && !selection('user0@example.test').disabled, 'List retry did not recover');
  results.push('List failure clears stale rows and retry recovers');
  document.getElementById('grant-test-result').textContent = JSON.stringify({ status: 'PASS', results });
} catch (error) {
  document.getElementById('grant-test-result').textContent = JSON.stringify({ status: 'FAIL', error: error.message, results });
}
