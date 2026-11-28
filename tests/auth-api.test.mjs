import test from "node:test";
import assert from "node:assert/strict";
import { createAuthClient } from "../src/api/auth.client.js";
import { LOGIN_FAILURE_MESSAGE } from "../src/lib/authMessages.js";
import { createWorkspaceApi } from "../src/features/workspace/api/workspaceApi.js";
import { createAdminDashboardApi } from "../src/pages/Admin/Dashboard/api/adminDashboardApi.js";
import { createParentLearnersApi } from "../src/pages/Parent/Learners/api/parentLearnersApi.js";
import { createParentReportsApi } from "../src/pages/Parent/Reports/api/parentReportsApi.js";
import { createLearnerReportApi } from "../src/pages/LearnerReport/api/learnerReportApi.js";
import { createStudioApi } from "../src/features/studio/studioClient.js";

const me = {
  id: "a",
  displayName: "Test",
  email: "test@example.com",
  plans: ["TEACHER"],
  roles: ["ADMIN"],
};
const token = {
  accessToken: "account-token",
  expiresIn: 60,
  refreshToken: null,
};
function setup() {
  const data = new Map(),
    calls = [],
    queue = [];
  let time = 1000;
  const storage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  };
  const options = {
    baseUrl: "https://example.com/finteen",
    storage,
    now: () => time,
    fetcher: async (url, init) => {
      calls.push({ url, ...init });
      const reply = queue.shift();
      if (reply instanceof Error) throw reply;
      assert.ok(reply, "Unexpected request");
      return {
        ok: reply.code === 0,
        status: reply.code === 0 ? 200 : 401,
        json: async () => reply,
      };
    },
  };
  return {
    auth: createAuthClient(options),
    options,
    calls,
    queue,
    advance: (n) => {
      time += n;
    },
  };
}

test("internal login uses its dedicated endpoint; Studio multipart preserves file and bearer", async () => {
  const { auth, calls, queue } = setup();
  const studioApi = createStudioApi(auth);
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.internalLogin(" staff@example.com ", "password");
  assert.ok(calls[0].url.endsWith("/api/auth/internal/login"));
  assert.deepEqual(JSON.parse(calls[0].body), {
    email: "staff@example.com",
    password: "password",
  });
  const asset = {
    id: "asset-1",
    ref: "{{ASSET_BASE}}/a/hash.webp",
    url: "https://example.com/a/hash.webp",
  };
  queue.push({ code: 0, result: { asset, duplicate: true } });
  const file = new Blob(["image-bytes"], { type: "image/png" });
  const body = new FormData();
  body.append("file", file);
  body.append("label", "Living room");
  body.append("chapterCode", "CH04");
  const result = await studioApi.upload("/api/studio/assets", body);
  assert.equal(result.duplicate, true);
  assert.equal(result.asset.ref, asset.ref);
  const upload = calls.at(-1);
  assert.ok(upload.url.endsWith("/finteen/api/studio/assets"));
  assert.equal(upload.method, "POST");
  assert.equal(upload.headers.Authorization, "Bearer account-token");
  assert.equal(upload.headers["Content-Type"], undefined);
  assert.ok(upload.body instanceof FormData);
  assert.equal(upload.body.get("file").size, file.size);
  assert.equal(upload.body.get("label"), "Living room");
  assert.equal(upload.body.get("chapterCode"), "CH04");
  queue.push({ code: 0, result: [asset] });
  const query = new URLSearchParams({
    kind: "IMAGE",
    chapter: "CH04",
    q: "An & nhà",
  });
  assert.deepEqual(await studioApi.get(`/api/studio/assets?${query}`), [asset]);
  const url = new URL(calls.at(-1).url);
  assert.equal(url.searchParams.get("kind"), "IMAGE");
  assert.equal(url.searchParams.get("chapter"), "CH04");
  assert.equal(url.searchParams.get("q"), "An & nhà");
  queue.push({ code: 3004, message: "Forbidden" });
  await assert.rejects(
    studioApi.upload("/api/studio/assets", body),
    (error) => error.code === 3004,
  );
});
test("every login endpoint masks server messages disclosing nonexistent accounts or the other portal", async () => {
  const attempts = [
    (client) => client.login("test@example.com", "password"),
    (client) => client.internalLogin("test@example.com", "password"),
    (client) => client.googleLogin("google-token"),
    (client) => client.slotLogin("kidcode1", "012345"),
  ];
  for (const attempt of attempts) {
    for (const message of ["Tài khoản không tồn tại.", "Tài khoản nội bộ phải đăng nhập tại /internal/login."]) {
      const { auth, queue } = setup();
      queue.push({ code: 3004, message });
      await assert.rejects(attempt(auth), (error) =>
        error.message === LOGIN_FAILURE_MESSAGE && error.code === 3004 && error.status === 401);
      assert.equal(auth.hasSession(), false);
    }
  }
});

test("registration has no session; resend uses encoded query and no body; forgot is public JSON", async () => {
  const { auth, calls, queue } = setup();
  queue.push({ code: 0, result: me }, { code: 0 }, { code: 0 });
  await auth.register({
    email: " test@example.com ",
    password: "password",
    displayName: " Test ",
  });
  assert.equal(auth.hasSession(), false);
  assert.deepEqual(JSON.parse(calls[0].body), {
    email: "test@example.com",
    password: "password",
    displayName: "Test",
  });
  await auth.resend("a+b@example.com");
  assert.match(calls[1].url, /verify\/resend\?email=a%2Bb%40example.com$/);
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].body, undefined);
  await auth.forgot("test@example.com");
  assert.equal(calls[2].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(calls[2].body), { email: "test@example.com" });
});
test("OTP verification exchanges a six-digit string for a session and fetches Guest profile", async () => {
  const { auth, calls, queue } = setup();
  queue.push(
    { code: 0, result: token },
    { code: 0, result: { ...me, plans: [] } },
  );
  await auth.verify(" test@example.com ", "012345");
  assert.ok(calls[0].url.endsWith("/api/auth/verify"));
  assert.equal(calls[0].method, "POST");
  assert.deepEqual(JSON.parse(calls[0].body), {
    email: "test@example.com",
    otp: "012345",
  });
  assert.equal(calls[0].headers.Authorization, undefined);
  assert.equal(calls[1].headers.Authorization, "Bearer account-token");
  assert.equal(auth.getSnapshot().actor.role, "guest");
});

test("OTP errors propagate without creating a session", async () => {
  for (const code of [3012, 3013, 3014]) {
    const { auth, queue } = setup();
    queue.push({ code, message: "OTP error" });
    await assert.rejects(
      auth.verify("test@example.com", "012345"),
      (e) => e.code === code,
    );
    assert.equal(auth.hasSession(), false);
  }
});

test("password reset sends email/otp/newPassword and does not auto-login", async () => {
  const { auth, calls, queue } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me }, { code: 0 });
  await auth.login("test@example.com", "old-password");
  await auth.resetPassword("test@example.com", "012345", "new-password");
  assert.ok(calls.at(-1).url.endsWith("/api/auth/password/reset"));
  assert.deepEqual(JSON.parse(calls.at(-1).body), {
    email: "test@example.com",
    otp: "012345",
    newPassword: "new-password",
  });
  assert.equal(calls.at(-1).headers.Authorization, undefined);
  assert.equal(auth.hasSession(), false);
  for (const code of [3017, 3018]) {
    queue.push({ code, message: "Reset error" });
    await assert.rejects(
      auth.resetPassword("test@example.com", "012345", "new-password"),
      (e) => e.code === code,
    );
  }
});

test("registration sends a trimmed optional phone and omits blank phone", async () => {
  const { auth, calls, queue } = setup();
  queue.push({ code: 0, result: me }, { code: 0, result: me });
  await auth.register({
    email: "test@example.com",
    password: "password",
    displayName: "Test",
    phone: " 0901234567 ",
  });
  assert.equal(JSON.parse(calls[0].body).phone, "0901234567");
  await auth.register({
    email: "test@example.com",
    password: "password",
    displayName: "Test",
    phone: "   ",
  });
  assert.equal(Object.hasOwn(JSON.parse(calls[1].body), "phone"), false);
});

test("login fetches me using ACCOUNT token, maps fresh plans, persists and restores with me", async () => {
  const { auth, queue, calls, options } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("test@example.com", "password");
  assert.equal(calls[0].headers.Authorization, undefined);
  assert.equal(calls[1].headers.Authorization, "Bearer account-token");
  assert.equal(auth.getSnapshot().actor.role, "teacher");
  assert.deepEqual(auth.getSnapshot().actor.roles, ["ADMIN"]);
  const restored = createAuthClient(options);
  assert.equal(restored.getSnapshot().actor, null);
  assert.equal(restored.getSnapshot().loading, true);
  queue.push({ code: 0, result: { ...me, plans: [] } });
  await restored.refresh();
  assert.equal(restored.getSnapshot().actor.role, "guest");
});
test("dual-plan context is selectable only from server plans", async () => {
  const { auth, queue } = setup();
  queue.push(
    { code: 0, result: token },
    { code: 0, result: { ...me, plans: ["PARENT", "TEACHER"] } },
  );
  await auth.login("test@example.com", "password");
  assert.equal(auth.getSnapshot().actor.role, "parent");
  auth.setContext("teacher");
  assert.equal(auth.getSnapshot().actor.role, "teacher");
  assert.throws(
    () => auth.setContext("admin"),
    (error) => error.code === 3004,
  );
});
test("profile update trims the display name, uses PATCH me and updates the active actor", async () => {
  const { auth, queue, calls } = setup();
  queue.push(
    { code: 0, result: token },
    { code: 0, result: me },
    { code: 0, result: { ...me, displayName: "Tên mới" } },
  );
  await auth.login("test@example.com", "password");
  await auth.updateProfile("  Tên mới  ");
  const call = calls.at(-1);
  assert.ok(call.url.endsWith("/api/auth/me"));
  assert.equal(call.method, "PATCH");
  assert.deepEqual(JSON.parse(call.body), { displayName: "Tên mới" });
  assert.equal(call.headers.Authorization, "Bearer account-token");
  assert.equal(auth.getSnapshot().actor.displayName, "Tên mới");
  assert.equal(auth.getSnapshot().actor.name, "Tên mới");
  assert.equal(auth.getSnapshot().actor.role, "teacher");
});
test("wrong old password does not logout; change password immediately replaces bearer; 3003 clears it", async () => {
  const { auth, calls, queue } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("test@example.com", "password");
  queue.push({ code: 3002, message: "Wrong password" });
  await assert.rejects(
    auth.changePassword("bad", "new-password"),
    (e) =>
      e.code === 3002 &&
      e.message === "Mật khẩu hiện tại không đúng. Vui lòng nhập lại.",
  );
  assert.ok(auth.getSnapshot().actor);
  queue.push(
    { code: 0, result: { ...token, accessToken: "new-token" } },
    { code: 0, result: me },
  );
  await auth.changePassword("old", "new-password");
  assert.ok(auth.getSnapshot().actor);
  assert.equal(auth.getSnapshot().loading, false);
  assert.equal(calls.at(-1).headers.Authorization, "Bearer new-token");
  queue.push({ code: 3003, message: "Expired" });
  await assert.rejects(auth.refresh(), (e) => e.code === 3003);
  assert.equal(auth.hasSession(), false);
  assert.equal(auth.getSnapshot().actor, null);
});
test("expiresIn is seconds and expired token is not sent", async () => {
  const { auth, queue, calls, advance } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("test@example.com", "password");
  advance(60001);
  await assert.rejects(
    auth.linkGoogle("firebase-id-token"),
    (e) => e.code === 3003,
  );
  assert.equal(calls.length, 2);
  assert.equal(auth.hasSession(), false);
});
test("Google exchange/link payload and conflict codes preserve session", async () => {
  const { auth, queue, calls } = setup();
  queue.push({ code: 3020, message: "Use password" });
  await assert.rejects(
    auth.googleLogin("firebase-token"),
    (e) => e.code === 3020,
  );
  assert.equal(auth.hasSession(), false);
  queue.push(
    { code: 0, result: token },
    { code: 0, result: me },
    { code: 3021, message: "Other account" },
    { code: 0 },
  );
  await auth.googleLogin("firebase-token");
  assert.deepEqual(JSON.parse(calls[1].body), {
    idToken: "firebase-token",
    provider: "GOOGLE",
  });
  await assert.rejects(auth.linkGoogle("another"), (e) => e.code === 3021);
  await auth.linkGoogle("same");
  assert.equal(calls.at(-1).headers.Authorization, "Bearer account-token");
  assert.ok(auth.getSnapshot().actor);
});

test("admin API methods use the account token and documented payloads", async () => {
  const { auth, queue, calls } = setup();
  const api = createAdminDashboardApi(auth);
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("admin@example.com", "password");
  queue.push(
    { code: 0, result: [] },
    { code: 0, result: { kind: "PARENT", price: 99000, months: 3 } },
    { code: 0, result: [] },
    { code: 0, result: { orderCode: 123, status: "PAID" } },
    {
      code: 0,
      result: { id: "account-1", email: "member@example.com", roles: [] },
    },
    {
      code: 0,
      result: [
        {
          id: "account-1",
          email: "member@example.com",
          roles: ["GAME_EDITOR"],
        },
      ],
    },
    {
      code: 0,
      result: [{ id: "log-1", targetId: "account-1", granted: true }],
    },
    { code: 0, result: { subjectId: "account-1", roles: ["GAME_EDITOR"] } },
    { code: 0, result: { subjectId: "account-1", roles: [] } },
    { code: 0, result: {} },
    { code: 0, result: { accountId: "account-1", kind: "PARENT", packs: 3, slots: 6 } },
    { code: 0, result: { kind: "PARENT", addonPrice: 49000 } },
  );
  await api.listPlans();
  await api.setPlanPrice("PARENT", 99000, 3);
  await api.listAdminTransactions({ status: "PENDING", page: 1, size: 20 });
  await api.reconcileTransaction(123);
  await api.findAdminAccount(" Member@Example.com ");
  await api.listAdminAccounts({ q: " member ", page: 2, size: 200 });
  await api.listAdminRoleLogs({ subjectId: " account-1 ", page: 2, size: 50 });
  await api.grantAdminRole({
    subjectId: " account-1 ",
    role: "GAME_EDITOR",
    reason: " Biên tập nội dung ",
  });
  await api.revokeAdminRole({
    subjectId: " account-1 ",
    role: "GAME_EDITOR",
    reason: " Không còn phụ trách ",
  });
  await api.grantEntitlement({
    accountId: "00000000-0000-0000-0000-000000000001",
    kind: "TEACHER",
    reason: " Demo ",
  });
  await api.grantEntitlementPack({
    accountId: "00000000-0000-0000-0000-000000000001",
    kind: "PARENT",
    packs: 3,
    reason: " Đền bù ",
  });
  await api.setAddonPrice("PARENT", 49000);
  assert.equal(calls[2].headers.Authorization, undefined);
  assert.equal(calls[3].method, "PUT");
  assert.deepEqual(JSON.parse(calls[3].body), { price: 99000 });
  assert.match(calls.at(-1).url, /\/api\/admin\/addon-price\/PARENT$/);
  assert.deepEqual(JSON.parse(calls.at(-1).body), { price: 49000 });
  assert.match(calls[4].url, /status=PENDING/);
  assert.equal(calls[5].method, "POST");
  assert.match(
    calls[6].url,
    /\/api\/admin\/accounts\?email=Member%40Example\.com$/,
  );
  assert.match(
    calls[7].url,
    /\/api\/admin\/accounts\/list\?page=2&size=100&q=member$/,
  );
  assert.match(
    calls[8].url,
    /\/api\/admin\/roles\/log\?page=2&size=50&subjectId=account-1$/,
  );
  assert.deepEqual(JSON.parse(calls[9].body), {
    subjectId: "account-1",
    role: "GAME_EDITOR",
    reason: "Biên tập nội dung",
  });
  assert.deepEqual(JSON.parse(calls[10].body), {
    subjectId: "account-1",
    role: "GAME_EDITOR",
    reason: "Không còn phụ trách",
  });
  assert.deepEqual(JSON.parse(calls[11].body), {
    accountId: "00000000-0000-0000-0000-000000000001",
    kind: "TEACHER",
    reason: "Demo",
  });
  assert.match(calls[12].url, /\/api\/entitlements\/grant-pack$/);
  assert.deepEqual(JSON.parse(calls[12].body), {
    accountId: "00000000-0000-0000-0000-000000000001",
    kind: "PARENT",
    packs: 3,
    reason: "Đền bù",
  });
  for (const call of calls.slice(3))
    assert.equal(call.headers.Authorization, "Bearer account-token");
});
test("admin reporting, detail and refund APIs preserve filters and payloads", async () => {
  const { auth, queue, calls } = setup();
  const api = createAdminDashboardApi(auth);
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("admin@example.com", "password");
  queue.push(
    { code: 0, result: {} },
    { code: 0, result: { items: [], totalElements: 0 } },
    { code: 0, result: {} },
    { code: 0, result: { orderCode: 123 } },
    { code: 0, result: { orderCode: 123, refundedAt: "2026-11-14T00:00:00Z" } },
    { code: 0, result: { items: [], totalElements: 0 } },
    { code: 0, result: { account: { id: "account-1" } } },
  );
  await api.getAdminDashboard();
  await api.listAdminTransactions({ status: "PAID", q: "member@example.com", from: "2026-10-16", to: "2026-11-14", refunded: false, page: 1, size: 200 });
  await api.getAdminTransactionStats({ from: "2026-10-16", to: "2026-11-14" });
  await api.getAdminTransaction(123);
  await api.refundAdminTransaction({ orderCode: 123, amount: null, reason: " Khách đổi ý " });
  await api.listAdminAccounts({ q: "member", role: "GAME_EDITOR", plan: "PARENT", page: 0, size: 20 });
  await api.getAdminAccount("account-1");
  assert.match(calls[2].url, /\/api\/admin\/dashboard$/);
  assert.match(calls[3].url, /status=PAID/);
  assert.match(calls[3].url, /q=member%40example\.com/);
  assert.match(calls[3].url, /from=2026-10-16/);
  assert.match(calls[3].url, /to=2026-11-14/);
  assert.match(calls[3].url, /refunded=false/);
  assert.match(calls[3].url, /size=100/);
  assert.match(calls[4].url, /transactions\/stats\?from=2026-10-16&to=2026-11-14$/);
  assert.match(calls[5].url, /transactions\/123$/);
  assert.equal(calls[6].method, "POST");
  assert.deepEqual(JSON.parse(calls[6].body), { reason: "Khách đổi ý" });
  assert.match(calls[7].url, /role=GAME_EDITOR/);
  assert.match(calls[7].url, /plan=PARENT/);
  assert.match(calls[8].url, /accounts\/account-1$/);
  for (const call of calls.slice(2)) assert.equal(call.headers.Authorization, "Bearer account-token");
});
test("payment API creates a VietQR order, lists, checks and cancels it", async () => {
  const { auth, queue, calls } = setup();
  const api = createWorkspaceApi(auth);
  queue.push(
    { code: 0, result: token },
    { code: 0, result: { ...me, plans: [] } },
  );
  await auth.login("user1@finteen.com", "password");
  queue.push(
    {
      code: 0,
      message: "OK",
      result: {
        orderCode: 1791234567890123,
        qrCode: "000201010212385700...",
        bin: "970422",
        accountNumber: "123456",
        accountName: "FINTEEN",
        amount: 2000,
        description: "FinTeen goi phu huynh",
        expiresAt: "2026-10-09T01:44:02Z",
      },
    },
    {
      code: 0,
      message: "OK",
      result: { orderCode: 1791234567890124, status: "PENDING" },
    },
    {
      code: 0,
      message: "OK",
      result: [{ orderCode: 1791234567890123, status: "PENDING" }],
    },
    {
      code: 0,
      message: "OK",
      result: {
        orderCode: 1791234567890123,
        status: "PENDING",
        amount: 2000,
        paidAt: null,
      },
    },
    { code: 0, message: "OK" },
  );
  const created = await api.createPayment("PARENT");
  const addon = await api.createAddonPayment("PARENT", 2.9);
  const history = await api.listPayments({ page: 0, size: 20 });
  const checked = await api.getPayment(created.orderCode);
  const cancelled = await api.cancelPayment(
    created.orderCode,
    "Người dùng hủy",
  );
  assert.equal(created.qrCode, "000201010212385700...");
  assert.equal(addon.orderCode, 1791234567890124);
  assert.equal(history[0].status, "PENDING");
  assert.equal(checked.status, "PENDING");
  assert.equal(cancelled, undefined);
  assert.deepEqual(JSON.parse(calls[2].body), { kind: "PARENT" });
  assert.match(calls[3].url, /\/api\/payments\/addon$/);
  assert.deepEqual(JSON.parse(calls[3].body), { kind: "PARENT", packs: 2 });
  assert.match(calls[4].url, /\/api\/payments\?page=0&size=20$/);
  assert.match(calls[5].url, /\/api\/payments\/1791234567890123$/);
  assert.match(
    calls[6].url,
    /\/cancel\?reason=Ng%C6%B0%E1%BB%9Di%20d%C3%B9ng%20h%E1%BB%A7y$/,
  );
  assert.equal(calls[6].method, "POST");
  for (const call of calls.slice(2))
    assert.equal(call.headers.Authorization, "Bearer account-token");
});
test("group and slot management APIs use documented methods and payloads", async () => {
  const { auth, queue, calls } = setup();
  const api = createParentLearnersApi(auth);
  queue.push(
    { code: 0, result: token },
    { code: 0, result: { ...me, plans: ["PARENT"] } },
  );
  await auth.login("parent@example.com", "password");
  queue.push(...Array.from({ length: 11 }, () => ({ code: 0, result: [] })));
  await api.listGroups();
  await api.getQuota();
  await api.openGroup(" Nhà mình ", "FAMILY");
  await api.confirmConsent("group-1");
  await api.closeGroup("group-1");
  await api.listGroupSlots("group-1");
  await api.groupCapacity("group-1");
  await api.openSlot({
    groupId: "group-1",
    displayName: " Bé An ",
    pin: "012345",
  });
  await api.openSlots("group-1", [{ displayName: " Bé Bình ", pin: "123456" }]);
  await api.wipeSlot("slot-1");
  await api.updateSlot("slot-1", " Bé An mới ", "654321");
  assert.match(calls[3].url, /\/api\/me\/quota$/);
  assert.deepEqual(JSON.parse(calls[4].body), {
    name: "Nhà mình",
    context: "FAMILY",
  });
  assert.equal(calls[5].method, "POST");
  assert.match(calls[5].url, /\/groups\/group-1\/consent$/);
  assert.equal(calls[6].method, "POST");
  assert.match(calls[6].url, /\/groups\/group-1\/close$/);
  assert.deepEqual(JSON.parse(calls[9].body), {
    groupId: "group-1",
    displayName: "Bé An",
    pin: "012345",
  });
  assert.deepEqual(JSON.parse(calls[10].body), {
    slots: [{ groupId: "group-1", displayName: "Bé Bình", pin: "123456" }],
  });
  assert.equal(calls[11].method, "DELETE");
  assert.equal(calls[12].method, "PATCH");
  assert.deepEqual(JSON.parse(calls[12].body), {
    displayName: "Bé An mới",
    pin: "654321",
  });
});

test("SLOT login normalizes code, replaces the ACCOUNT session and restores the kid actor", async () => {
  const { auth, queue, calls, options } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("teacher@example.com", "password");
  queue.push({
    code: 0,
    result: {
      accessToken: "slot-token",
      refreshToken: null,
      expiresIn: 28800,
      slot: {
        id: "slot-1",
        displayName: "Bé An",
        badge: null,
        groupContext: "FAMILY",
      },
    },
  });
  await auth.slotLogin(" k7mpq2xa ", "012345");
  assert.deepEqual(JSON.parse(calls.at(-1).body), {
    code: "K7MPQ2XA",
    pin: "012345",
  });
  assert.equal(calls.at(-1).headers.Authorization, undefined);
  assert.equal(auth.getSnapshot().actor.role, "kid");
  assert.equal(auth.getSnapshot().actor.name, "Bé An");
  assert.equal(auth.getSnapshot().actor.learnerRole, "child");
  assert.equal(auth.getSnapshot().actor.plan, "parent");
  assert.equal(JSON.parse(options.storage.getItem("finteen.account.v1:https://example.com/finteen")), null);
  const restored = createAuthClient(options);
  assert.equal(restored.getSnapshot().actor.role, "kid");
  assert.equal(restored.getSnapshot().actor.name, "Bé An");
  assert.equal(restored.hasSession(), true);
  queue.push({
    code: 0,
    result: {
      accessToken: "class-slot-token",
      refreshToken: null,
      expiresIn: 28800,
      slot: {
        id: "slot-2",
        displayName: "Bạn Bình",
        badge: "blue",
        groupContext: "CLASS",
      },
    },
  });
  await restored.slotLogin("pwq3whsu", "654321");
  assert.equal(restored.getSnapshot().actor.name, "Bạn Bình");
  assert.equal(restored.getSnapshot().actor.learnerRole, "student");
  assert.equal(restored.getSnapshot().actor.plan, "teacher");
});

test("an expired SLOT cannot restore the previous adult session after refresh or reload", async () => {
  const { auth, queue, calls, options, advance } = setup();
  queue.push({ code: 0, result: token }, { code: 0, result: me });
  await auth.login("adult@example.com", "password");
  queue.push({ code: 0, result: {
    accessToken: "slot-token", expiresIn: 1,
    slot: { id: "child", displayName: "Child", groupContext: "FAMILY" },
  } });
  await auth.slotLogin("CHILD", "012345");
  advance(1001);
  auth.checkExpiry();
  const requestCount = calls.length;
  await auth.refresh();
  assert.equal(auth.getSnapshot().actor, null);
  assert.equal(auth.hasSession(), false);
  const restored = createAuthClient(options);
  await restored.refresh();
  assert.equal(restored.getSnapshot().actor, null);
  assert.equal(restored.hasSession(), false);
  assert.equal(calls.length, requestCount, "expired child must not request the old adult profile");
});

test("legacy storage with both ACCOUNT and SLOT never falls back to the adult account", async () => {
  for (const expiredSlot of [false, true]) {
    const { options, advance, calls } = setup();
    options.storage.setItem("finteen.account.v1:https://example.com/finteen", JSON.stringify({ type: "ACCOUNT", accessToken: "adult-token", expiresAt: 100000 }));
    options.storage.setItem("finteen.slot.v1:https://example.com/finteen", JSON.stringify({
      type: "SLOT", accessToken: "child-token", code: "CHILD", expiresAt: expiredSlot ? 999 : 2000,
      slot: { id: "child", displayName: "Child", groupContext: "FAMILY" },
    }));
    const restored = createAuthClient(options);
    assert.equal(restored.getSnapshot().actor?.role || null, expiredSlot ? null : "kid");
    assert.equal(JSON.parse(options.storage.getItem("finteen.account.v1:https://example.com/finteen")), null);
    advance(2000); restored.checkExpiry(); await restored.refresh();
    assert.equal(restored.hasSession(), false);
    assert.equal(restored.getSnapshot().actor, null);
    assert.equal(restored.getSnapshot().loading, false);
    assert.equal(calls.length, 0);
  }
});

test("late adult login and entitlement responses cannot replace a successful SLOT login", async () => {
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) };
  let finishLogin, finishEntitlements;
  let deferLogin = false;
  const response = (result) => ({ ok: true, status: 200, json: async () => ({ code: 0, result }) });
  const auth = createAuthClient({ baseUrl: "https://test.invalid", storage, fetcher: async (url) => {
    if (url.endsWith("/slots/login")) return response({ accessToken: "child-token", expiresIn: 60, slot: { id: "child", displayName: "Child", groupContext: "CLASS" } });
    if (url.endsWith("/entitlements")) return new Promise((resolve) => { finishEntitlements = () => resolve(response([{ id: "adult-entitlement" }])); });
    if (url.endsWith("/me")) return response(me);
    if (deferLogin) return new Promise((resolve) => { finishLogin = () => resolve(response(token)); });
    return response(token);
  } });
  await auth.login("adult@example.com", "password");
  const entitlements = auth.ensureEntitlements();
  deferLogin = true;
  const adultLogin = auth.login("adult@example.com", "password");
  await auth.slotLogin("CHILD", "012345");
  finishLogin(); finishEntitlements();
  await Promise.all([adultLogin, entitlements]);
  assert.equal(auth.getSnapshot().actor.role, "kid");
  assert.equal(auth.getSnapshot().entitlements, null);
  assert.equal(auth.getSnapshot().entitlementsLoading, false);
  assert.equal(JSON.parse(storage.getItem("finteen.account.v1:https://test.invalid")), null);
});

test("logout during SLOT login prevents the late response from restoring a session", async () => {
  let finish;
  const auth = createAuthClient({ baseUrl: "https://test.invalid", storage: { getItem() {}, setItem() {} }, fetcher: () => new Promise((resolve) => {
    finish = () => resolve({ ok: true, status: 200, json: async () => ({ code: 0, result: {
      accessToken: "child-token", expiresIn: 60, slot: { id: "child", displayName: "Child", groupContext: "FAMILY" },
    } }) });
  }) });
  const pending = auth.slotLogin("CHILD", "012345");
  auth.logout(); finish();
  await pending;
  assert.equal(auth.hasSession(), false);
  assert.equal(auth.getSnapshot().actor, null);
});

test("SLOT sessions use session storage and signOut revokes before clearing learner data", async () => {
  const accountData = new Map(), slotData = new Map(), calls = [], events = [];
  const storage = (data) => ({
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
  });
  const auth = createAuthClient({
    baseUrl: "https://example.com",
    storage: storage(accountData),
    slotStorage: storage(slotData),
    beforeSlotSignOut: async (slot) => events.push(`flush:${slot.code}`),
    clearSlotData: (slot) => events.push(`clear:${slot.slot.id}`),
    fetcher: async (url, init) => {
      calls.push({ url, ...init });
      if (url.endsWith("/api/auth/logout")) events.push("revoke");
      const result = url.endsWith("/api/slots/login")
        ? { accessToken: "slot-token", expiresIn: 60, slot: { id: "kid-1", displayName: "Kid", groupContext: "FAMILY" } }
        : null;
      return { ok: true, status: 200, json: async () => ({ code: 0, result }) };
    },
  });
  await auth.slotLogin("kidcode1", "012345");
  assert.equal(JSON.parse(accountData.get("finteen.slot.v1:https://example.com")), null);
  assert.equal(JSON.parse(slotData.get("finteen.slot.v1:https://example.com")).accessToken, "slot-token");
  await auth.signOut();
  assert.match(calls.at(-1).url, /\/api\/auth\/logout$/);
  assert.equal(calls.at(-1).headers.Authorization, "Bearer slot-token");
  assert.deepEqual(events, ["flush:KIDCODE1", "revoke", "clear:kid-1"]);
  assert.equal(auth.hasSession(), false);
  assert.equal(JSON.parse(slotData.get("finteen.slot.v1:https://example.com")), null);
});

test("report APIs use ACCOUNT authentication and encoded resource ids", async () => {
  const { auth, queue, calls } = setup();
  const reportsApi = createParentReportsApi(auth);
  const learnerApi = createLearnerReportApi(auth);
  queue.push(
    { code: 0, result: token },
    { code: 0, result: { ...me, plans: ["PARENT"] } },
  );
  await auth.login("parent@example.com", "password");
  queue.push(
    { code: 0, result: { rows: [] } },
    { code: 0, result: { chapters: [] } },
    { code: 0, result: { chapter: { number: 2 } } },
    { code: 0, result: { learner: {}, progress: {} } },
    { code: 0, result: { paper: [] } },
  );
  await reportsApi.getGroupReport("group/one");
  await reportsApi.getCourseReport("group/one");
  await reportsApi.getChapterReport("group/one", 2);
  await learnerApi.getSlotReport("slot/one");
  await learnerApi.getQuizResult("quiz/one", "slot/one");
  assert.match(calls[2].url, /\/api\/groups\/group%2Fone\/report$/);
  assert.match(calls[3].url, /\/api\/groups\/group%2Fone\/reports\/course$/);
  assert.match(calls[4].url, /\/api\/groups\/group%2Fone\/reports\/chapters\/2$/);
  assert.match(calls[5].url, /\/api\/slots\/slot%2Fone\/report$/);
  assert.match(calls[6].url, /\/api\/quizzes\/quiz%2Fone\/results\/slot%2Fone$/);
  assert.equal(calls[2].headers.Authorization, "Bearer account-token");
  assert.equal(calls[3].headers.Authorization, "Bearer account-token");
  assert.equal(calls[4].headers.Authorization, "Bearer account-token");
  assert.equal(calls[5].headers.Authorization, "Bearer account-token");
  assert.equal(calls[6].headers.Authorization, "Bearer account-token");
});

test("learner dashboard uses the SLOT bearer, caches the result and clears revoked SLOT sessions", async () => {
  const { auth, queue, calls } = setup();
  queue.push({
    code: 0,
    result: {
      accessToken: "slot-token",
      expiresIn: 28800,
      slot: {
        id: "slot-1",
        displayName: "Bé An",
        badge: null,
        groupContext: "FAMILY",
      },
    },
  });
  await auth.slotLogin("kidcode1", "012345");
  const dashboard = {
    learner: {
      id: "slot-1",
      displayName: "Bé An",
      badge: null,
      groupContext: "FAMILY",
      groupName: "Nhà mình",
    },
    progress: {
      totalChapters: null,
      completedChapters: 0,
      chaptersDone: [],
      continueChapter: 1,
      lastPlayedAt: null,
    },
    quizzes: null,
    achievements: [],
    recentActivities: [],
  };
  queue.push({ code: 0, result: dashboard });
  assert.equal(
    (await auth.ensureLearnerDashboard()).learner.groupName,
    "Nhà mình",
  );
  assert.equal(calls.at(-1).headers.Authorization, "Bearer slot-token");
  assert.match(calls.at(-1).url, /\/api\/learner\/dashboard$/);
  const requestCount = calls.length;
  await auth.ensureLearnerDashboard();
  assert.equal(calls.length, requestCount);
  queue.push({ code: 3009, message: "Slot đã kết thúc" });
  await assert.rejects(
    auth.ensureLearnerDashboard({ force: true }),
    (error) => error.code === 3009,
  );
  assert.equal(auth.getSnapshot().actor, null);
  assert.equal(auth.hasSession(), false);
});
test("late learner dashboard responses cannot populate another learner's session or clear its pending request", async () => {
  const { options, queue } = setup();
  const dashboards = [];
  const auth = createAuthClient({
    ...options,
    fetcher: (url, init) => url.endsWith("/api/learner/dashboard")
      ? new Promise((resolve) => dashboards.push(resolve))
      : options.fetcher(url, init),
  });
  const login = async (id) => {
    queue.push({ code: 0, result: {
      accessToken: `token-${id}`, expiresIn: 60,
      slot: { id, displayName: id, groupContext: "FAMILY" },
    } });
    await auth.slotLogin(id, "012345");
  };
  const reply = (id, chaptersDone) => ({
    ok: true, status: 200,
    json: async () => ({ code: 0, result: { learner: { id }, progress: { chaptersDone } } }),
  });
  await login("a");
  const oldRequest = auth.ensureLearnerDashboard();
  await login("b");
  const newRequest = auth.ensureLearnerDashboard();
  dashboards[0](reply("a", [1]));
  await oldRequest;
  assert.equal(auth.getSnapshot().learnerDashboard, null);
  assert.equal(auth.getSnapshot().learnerDashboardLoading, true);
  const duplicate = auth.ensureLearnerDashboard();
  assert.equal(dashboards.length, 2);
  dashboards[1](reply("b", []));
  await Promise.all([newRequest, duplicate]);
  assert.equal(auth.getSnapshot().learnerDashboard.learner.id, "b");
  assert.deepEqual(auth.getSnapshot().learnerDashboard.progress.chaptersDone, []);
});

test("network failures are retryable, not a silent success or fake demo login", async () => {
  const { auth, queue } = setup();
  queue.push({ code: 0, result: token }, new Error("Offline"));
  await assert.rejects(
    auth.login("test@example.com", "password"),
    /Không kết nối/,
  );
  assert.equal(auth.getSnapshot().actor, null);
  queue.push({ code: 0, result: me });
  await auth.refresh();
  assert.ok(auth.getSnapshot().actor);
  auth.logout();
  assert.equal(auth.hasSession(), false);
});

test("logout wins over an in-flight login response", async () => {
  let resolve;
  const auth = createAuthClient({
    baseUrl: "https://example.com",
    storage: { getItem() {}, setItem() {} },
    fetcher: () =>
      new Promise((r) => {
        resolve = r;
      }),
  });
  const pending = auth.login("test@example.com", "password");
  auth.logout();
  resolve({
    ok: true,
    status: 200,
    json: async () => ({ code: 0, result: token }),
  });
  await pending;
  assert.equal(auth.hasSession(), false);
  assert.equal(auth.getSnapshot().actor, null);
});
