import test from "node:test";
import assert from "node:assert/strict";
import { createSession } from "../src/pages/Kid/Dashboard/hooks/playSession.js";

const question = { sceneId: "Q", options: [{ id: "A" }] };
const block = { step: 7, coinsBefore: 1, coins: 4, play: [], question };
const flush = () => new Promise(resolve => setImmediate(resolve));
function setup(t, api = {}, start) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  globalThis.document = { hidden: false };
  const states = [];
  const session = createSession({ load: async () => block, ...api }, start, s => states.push(s));
  session.retry();
  t.after(() => { session.dispose(); delete globalThis.document; delete navigator.onLine; });
  return { session, state: () => states.at(-1), tick: n => t.mock.timers.tick(n) };
}
test("play, pause, restore the same beat and reconcile coins", async t => {
  const { session, state, tick } = setup(t, { load: async () => ({ ...block, play: [
    { type: "BEAT", art: "a" }, { type: "BEAT" }, { type: "COINS", balanceAfter: 3 },
  ] }) });
  await flush();
  assert.equal(state().coins, 1);
  session.advance();
  session.disconnect();
  assert.equal(state().phase, "OFFLINE");
  session.connect();
  await flush();
  assert.equal(state().index, 1);
  assert.equal(state().scene.art, "a");
  session.advance();
  assert.equal(state().coins, 3);
  tick(1000);
  assert.equal(state().coins, 4);
  assert.equal(state().phase, "ASKING");
});
test("debounce, hidden tab, one pending choice and exact retries including 5s recovery", async t => {
  const calls = [];
  const { session, state, tick } = setup(t, { choose: async payload => {
    calls.push(payload);
    if (calls.length < 5) throw { status: calls.length === 1 ? 0 : 503 };
    return { ...block, step: 8, finished: true, question: null };
  } });
  await flush();
  session.choose("A");
  assert.equal(calls.length, 0);
  tick(500);
  document.hidden = true;
  session.hide();
  document.hidden = false;
  session.choose("A");
  session.choose("A");
  await flush();
  assert.equal(calls.length, 1);
  for (const ms of [1000,3000,8000]) { tick(ms); await flush(); }
  assert.equal(state().phase, "OFFLINE");
  tick(5000);
  await flush();
  assert.equal(state().phase, "FINISHED");
  assert.equal(calls.length, 5);
  for (const body of calls) assert.deepEqual(body, { step: 7, sceneId: "Q", optionId: "A", thinkMs: null });
});
test("offline at question, then sending, no overlapping requests", async t => {
  let finish, calls = 0;
  const { session, state, tick } = setup(t, { choose: data => {
    assert.equal(data.thinkMs, null);
    calls++;
    return new Promise(resolve => { finish = resolve; });
  } });
  await flush();
  tick(500);
  session.disconnect();
  session.connect();
  await flush();
  session.choose("A");
  session.disconnect();
  assert.equal(state().phase, "OFFLINE");
  session.connect();
  session.retry();
  assert.equal(calls, 1);
  finish({ ...block, step: 8 });
  await flush();
  assert.equal(state().block.step, 8);
});
for (const [code, phase] of [[7005,"ASKING"],[7006,"ASKING"],[7007,"STOPPED"],[7008,"NEED_GOAL"]]) {
  test("handle " + code, async t => {
    let loads = 0;
    const { state } = setup(t, { load: async () => {
      if (++loads === 1) throw { code, status: 409 };
      return block;
    } });
    await flush();
    assert.equal(state().phase, phase);
  });
}
test("missing result, single start, discard late reply after unmount", async t => {
  let starts = 0;
  const { state, session } = setup(t, { load: async () => undefined }, async () => { starts++; return block; });
  await flush();
  assert.equal(state().phase, "NOT_STARTED");
  session.begin();
  session.begin();
  session.dispose();
  await flush();
  assert.equal(starts, 1);
  assert.equal(state().phase, "LOADING");
});

test("slot goals: send on create and edit, omit when locked, propagate to each bulk item", async t => {
  const { auth } = await import("../src/api/auth.api.js");
  const { parentLearnersApi } = await import("../src/pages/Parent/Learners/api/parentLearnersApi.js");
  const { teacherGroupsApi } = await import("../src/pages/Teacher/Groups/api/teacherGroupsApi.js");
  t.mock.method(auth, "accountRequest", (_, options) => options.body);
  for (const api of [parentLearnersApi, teacherGroupsApi]) {
    const item = { displayName: "An", pin: "123456", goalName: " Ball " };
    assert.equal(api.openSlot(item).goalName, "Ball");
    assert.equal(api.updateSlot("1","An","",null).goalName, undefined);
    assert.equal(api.updateSlot("1","An","","Book").goalName, "Book");
    assert.deepEqual(api.openSlots("g",[item,item]).slots.map(row => row.goalName), ["Ball","Ball"]);
  }
});
