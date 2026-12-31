import Picture from "./Picture";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronRight, Coins, Gift, Home, Moon, Sun, SunMedium } from "lucide-react";
import { useStoryTime } from "../hooks/useStoryTime";
import { StoryTime } from "./StoryTime";
import JourneyCelebration from "./JourneyCelebration";
import SceneVoice from "./game/SceneVoice";
import { goalMessage } from "../hooks/playSession";
import "./play-run.css";

const names = { ME: "Mẹ", HANH: "Cô Hạnh", LAN: "Cô Lan", NAM: "Nam", MINH: "Minh" };
const periods = { MORNING: "Sáng", NOON: "Trưa", AFTERNOON: "Chiều", EVENING: "Tối", NIGHT: "Tối" };
const hideBroken = e => { e.currentTarget.hidden = true; };
const ignoreRepeat = e => { if (e.repeat) e.preventDefault(); };

function SceneTransition({ scene }) {
  // A new line of dialogue often reuses the same illustration.
  const art = scene?.art;
  const castKey = JSON.stringify(scene?.cast || []);
  const [frames, setFrames] = useState([]);
  useEffect(() => {
    let active = true;
    const cast = JSON.parse(castKey);
    const urls = [art, ...cast.map(person => person.url)].filter(Boolean);
    const decoded = urls.map(url => {
      const image = new Image();
      image.src = url;
      return image.decode();
    });
    const frame = { art, cast, key: JSON.stringify([art, castKey]) };
    const reveal = () => {
      if (!active) return;
      active = false;
      clearTimeout(timeout);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setFrames(previous => {
        const last = previous.at(-1);
        if (last?.key === frame.key) return previous;
        return last && !reduced ? [last, frame] : [frame];
      });
    };
    // A slow or broken illustration must never block the story.
    const timeout = setTimeout(reveal, 1500);
    Promise.allSettled(decoded).then(reveal);
    return () => { active = false; clearTimeout(timeout); };
  }, [art, castKey]);

  return frames.map((frame, i) => (
    <div key={frame.key} aria-hidden="true"
      className={i === 0 ? "story-frame" : frames[0].art === frame.art ? "story-frame change-cast" : "story-frame change-scene"}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && i > 0) {
          setFrames(current => current.at(-1) === frame ? [frame] : current);
        }
      }}>
      {frame.art && <img className="story-bleed" alt="" src={frame.art} onError={hideBroken} />}
      <Picture scene={frame} />
    </div>
  ));
}

function StoryBar({ home, day, period, goal, run, finished }) {
  const Light = period === "MORNING" ? Sun : ["NOON", "AFTERNOON", "WORK", "WAY_HOME"].includes(period) ? SunMedium : Moon;
  const { daysLeft, promises } = run.summary || {};
  return <header className="run-bar">
    <Link to={home} aria-label="Về trang chính" title="Về trang chính"><Home size={23} /></Link>
    <div className="story-day">
      <Light size={25} aria-hidden="true" />
      <strong>Ngày {day}<small> / 14</small></strong>
      {periods[period] && <span>{periods[period]}</span>}
    </div>
    <div className="story-purse">
      <div className="story-coins"><Coins size={25} /><b>{run.coins} xu</b></div>
      <div className="story-goal">
        <div><Gift size={17} /><b>{goal}</b><span>{run.coins} / 100 xu</span></div>
        <progress value={run.coins} max={100} aria-label="Tiến độ để dành xu" />
        {!finished && daysLeft != null && <small>{daysLeft === 0 ? "Đủ xu rồi" : "Khoảng " + daysLeft + " ngày nữa"}</small>}
      </div>
    </div>
    {!!promises?.length && <div className="story-promises">{promises.map((item, i) =>
      <span key={i}>{item.label} · {item.direction === "TO_CHILD" ? "Sẽ nhận" : "Còn thiếu"} {item.amount} xu</span>)}</div>}
  </header>;
}

function Options({ run }) {
  const { question } = run.block;
  const gallery = question.options.some(option => option.picture);
  return <div role="group" aria-labelledby="run-prompt" className={gallery ? "run-question story-album" : "run-question story-book"}>
    {!gallery && <img className="story-ornament" src="/images/map/choice-village.webp" alt="" />}
    <div className="story-sheet">
    <h2 id="run-prompt" aria-live="polite">{question.text}</h2>
    {gallery && question.options.length > 8 && (
      <p className="run-gallery-guide">Có {question.options.length} hình. Cuộn xuống để xem thêm ↓</p>
    )}
    <div className={gallery ? "run-options gallery" : "run-options"}>
      {question.options.map((option, index) => <button key={option.id} type="button" disabled={!run.ready}
        aria-pressed={run.selected === option.id} onKeyDown={ignoreRepeat} onClick={() => run.choose(option.id)}>
        {option.picture && <Picture scene={option.picture} />}
        {!gallery && <span className="story-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>}
        <b>{option.text}</b>
        {option.think && <small>{option.think}</small>}
        {option.price > 0 && option.text?.trim().toLowerCase() !== `${option.price} xu` && <span>{option.price} xu </span>}
        {option.goalDelayDays > 0 && <span>lùi {option.goalDelayDays} ngày</span>}
        {!gallery && <ChevronRight className="story-arrow" aria-hidden="true" />}
      </button>)}
    </div>
    </div>
  </div>;
}

function Connection({ run }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="run-dialog" ref={ref} onCancel={e => e.preventDefault()}>
    <div role="alert">{run.phase === "OFFLINE" ? <>Mất mạng rồi. Có mạng lại là em chơi tiếp đúng chỗ này.
      <button type="button" onClick={run.retry}>Thử lại</button></> : "Đang nối lại…"}</div>
  </dialog>;
}

export default function GamePlayer({ run, name, demo, home = demo ? "/dashboard/demo" : "/dashboard/kid" }) {
  const { phase, beat, block, scene } = run;
  const lastAdvance = useRef(-Infinity);
  const playing = phase === "PLAYING" && beat?.type === "BEAT";
  const change = useStoryTime(scene?.day ?? block?.day, periods[scene?.period], playing);
  const canAdvance = playing && !change;
  function advanceOnce() {
    const now = performance.now();
    if (!canAdvance || now - lastAdvance.current < 350) return;
    lastAdvance.current = now;
    run.advance();
  }
  useEffect(() => {
    if (!canAdvance) return;
    function onSpace(event) {
      if (event.code !== "Space" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target.closest?.("input, textarea, select, a, [contenteditable], button:not(.run-advance)")) return;
      event.preventDefault();
      if (!event.repeat) advanceOnce();
    }
    window.addEventListener("keydown", onSpace);
    return () => window.removeEventListener("keydown", onSpace);
  });
  useEffect(() => {
    const urls = new Set(block?.preload || []);
    for (const beat of block?.play || []) {
      if (beat.art) urls.add(beat.art);
      for (const person of beat.cast || []) if (person.url) urls.add(person.url);
    }
    for (const url of urls) new Image().src = url;
  }, [block]);
  if (phase === "LOGIN") return <Navigate replace to="/login?as=kid" />;
  const paused = phase === "OFFLINE" || phase === "RECONNECTING";
  if (paused && !block) return <section className="play-run"><Connection run={run} /></section>;
  const messages = {
    NOT_STARTED: `Chào ${name || "em"}! Cùng bắt đầu hành trình nhé!`,
    NEED_GOAL: goalMessage, LOADING: "Đang tải hành trình…",
    STOPPED: "Game đang tạm dừng để kiểm tra", ERROR: run.message,
  };
  if (Object.hasOwn(messages, phase)) return <section className="run-notice">
    <BookOpen aria-hidden="true" size={36} />
    <h2 role="status">{messages[phase]}</h2>
    {phase === "NOT_STARTED" && <button onClick={run.begin}>Bắt đầu</button>}
    {["NEED_GOAL","ERROR"].includes(phase) && <button onClick={run.retry}>Thử lại</button>}
    <Link to={home}>Về trang chính</Link>
  </section>;
  const asking = phase === "ASKING" || phase === "SENDING" || (paused && !beat && block.question != null);
  const finished = phase === "FINISHED";
  const dialogue = <span className="run-line" aria-live="polite">
    <b>{Object.hasOwn(names, scene?.speaker) ? names[scene.speaker] : <BookOpen size={19} aria-label="Lời kể" />}</b>
    <span key={block.step + ":" + run.index}>{scene?.text}</span>
  </span>;
  const day = asking ? block.day : scene?.day ?? block.day;
  return <section className="play-run">
    {paused && <Connection run={run} />}
    {!change && <StoryBar home={home} day={day} period={scene?.period} run={run} finished={finished}
      goal={demo ? "Món em thích" : block.goalName} />}
    <div className="run-stage">
      <SceneTransition scene={scene} />
      {change && <StoryTime change={change} />}
      {finished && !demo && <JourneyCelebration finished />}
      {!change && run.message && <span className="run-hint">{run.message}</span>}
      {change ? null : asking ? <Options run={run} /> : beat?.type === "COINS" ?
        <strong role="status" className="run-change">{beat.amount > 0 ? "+" : ""}{beat.amount} xu {beat.label}</strong> :
        <div className="run-caption">
          {finished ? <>{dialogue}<Link replace={!demo} to={demo ? "/register" : home}>{demo ? "Đăng ký để chơi tiếp" : <><Home size={20} aria-hidden="true" />Hoàn thành · Về trang chủ</>}</Link></> :
            <button className="run-advance" type="button" disabled={!canAdvance} aria-keyshortcuts="Space"
              onKeyDown={ignoreRepeat} onClick={advanceOnce}>
              {dialogue}
              <span className="run-next">Tiếp <ArrowRight size={17} /></span>
            </button>}
          {!paused && beat?.voiceUrl && <SceneVoice key={block.step + ":" + run.index} src={beat.voiceUrl} />}
        </div>}
    </div>
  </section>;
}
