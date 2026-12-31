export const goalMessage = "Nhờ ba mẹ hoặc thầy cô đặt món mục tiêu cho em trước nhé";
const delays = [1000, 3000, 8000];

export function createSession(api, start, emit) {
  let state = { phase: "LOADING" };
  let alive = true, busy = false, offline = navigator.onLine === false;
  let pending, timer, startedAt, invalidTime, interrupted;
  const update = patch => {
    state = { ...state, ...patch };
    emit(state);
  };
  function schedule(fn, delay) {
    clearTimeout(timer);
    timer = setTimeout(fn, delay);
  }
  function advance() {
    if (state.phase !== "PLAYING") return;
    show(state.index + 1);
  }
  function show(index) {
    clearTimeout(timer);
    const { block } = state;
    const beat = block.play[index];
    if (beat) {
      update({ phase: "PLAYING", index, beat,
        coins: beat.type === "COINS" ? beat.balanceAfter : state.coins,
        scene: beat.type === "BEAT" ? { ...beat, art: beat.art || state.scene?.art } : state.scene });
      if (beat.type === "COINS") schedule(advance, 1000);
      return;
    }
    const phase = block.finished ? "FINISHED" : "ASKING";
    update({ phase, index, beat: null, coins: block.coins, summary: block, ready: false });
    if (phase === "ASKING") {
      invalidTime = document.hidden;
      schedule(() => {
        startedAt = performance.now();
        update({ ready: true });
      }, 500);
    }
  }
  function pause() {
    invalidTime = true;
    if (["PLAYING", "ASKING"].includes(state.phase)) interrupted = state;
    update({ phase: "OFFLINE" });
    schedule(retry, 5000);
  }
  function retry() {
    if (!alive || busy) return;
    if (offline && !navigator.onLine) return pause();
    offline = false;
    request(pending || { kind: "load" });
  }
  async function request(job, attempt = 0) {
    if (!alive || busy) return;
    clearTimeout(timer);
    busy = true;
    pending = job;
    try {
      const block = await (job.kind === "start" ? start() :
        job.kind === "choose" ? api.choose(job.body) : api.load());
      if (!alive) return;
      if (offline) return pause();
      if (block != null && (!Array.isArray(block.play) || (!block.finished && !block.question?.options?.length))) {
        throw new Error("Chưa tải được nội dung trò chơi.");
      }
      pending = null;
      const saved = interrupted;
      interrupted = null;
      if (block == null) return update({ phase: "NOT_STARTED", block: null, summary: null, scene: null });
      if (saved && job.kind === "load" && saved.block.step === block.step && saved.block.finished === block.finished) {
        update(saved);
        if (saved.phase === "PLAYING") show(saved.index);
        else if (!saved.ready) {
          show(saved.index);
          invalidTime = true;
        }
        return;
      }
      update({ block, coins: block.coinsBefore, selected: null, ready: false, message: job.message });
      show(0);
    } catch (error) {
      if (!alive) return;
      if (offline || error.status === 0 || error.status >= 500) {
        if (offline || attempt >= delays.length || state.phase === "OFFLINE") return pause();
        update({ phase: "RECONNECTING" });
        schedule(() => request(job, attempt + 1), delays[attempt]);
        return;
      }
      pending = null;
      interrupted = null;
      if ([7005, 7006].includes(error.code) && !job.message) {
        return queueMicrotask(() => request({ kind: "load", message: "Mình tiếp từ chỗ này nhé." }));
      }
      const phase = error.status === 401 ? "LOGIN" : error.code === 7007 ? "STOPPED" :
        error.code === 7008 ? "NEED_GOAL" : "ERROR";
      update({ phase, message: error.message });
    } finally {
      busy = false;
    }
  }
  function choose(id) {
    if (busy || state.phase !== "ASKING" || !state.ready || offline) return;
    const { step, question } = state.block;
    const body = { step, sceneId: question.sceneId, optionId: id,
      thinkMs: invalidTime || document.hidden ? null : Math.round(performance.now() - startedAt) };
    update({ phase: "SENDING", selected: id, ready: false });
    request({ kind: "choose", body });
  }
  return {
    retry, advance, choose,
    begin() {
      if (state.phase !== "NOT_STARTED" || busy) return;
      update({ phase: "LOADING" });
      request({ kind: "start" });
    },
    hide() { if (document.hidden) invalidTime = true; },
    disconnect() {
      if (["STOPPED", "FINISHED", "LOGIN"].includes(state.phase)) return;
      offline = true;
      pause();
    },
    connect() {
      offline = false;
      if (state.phase === "OFFLINE") retry();
    },
    dispose() { alive = false; clearTimeout(timer); },
  };
}
