import { useEffect, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, Coins, Home } from "lucide-react";
import SceneVoice from "./game/SceneVoice";
import { goalMessage } from "../hooks/playSession";
import "./play-run.css";

const names = { ME: "Mẹ", HANH: "Cô Hạnh", LAN: "Cô Lan", NAM: "Nam", MINH: "Minh" };
const periods = { MORNING: "Sáng", AFTERNOON: "Chiều", EVENING: "Tối", NIGHT: "Tối" };
const positions = [
  {}, { LEFT: 24, RIGHT: 76 }, { LEFT: 24, RIGHT: 76 },
  { LEFT: 18, CENTER: 48, RIGHT: 79 }, { LEFT: 14, CENTER: 39, FAR: 61, RIGHT: 84 },
];
const hideBroken = e => { e.currentTarget.hidden = true; };
const ignoreRepeat = e => { if (e.repeat) e.preventDefault(); };

function Picture({ scene }) {
  const cast = scene?.cast || [];
  return <div className="run-picture">
    {scene?.art && <img key={scene.art} className="run-backdrop" src={scene.art} alt="" onError={hideBroken} />}
    {[...cast].sort((a,b) => Number(b.at === "FAR") - Number(a.at === "FAR")).map((person, i) => {
      const far = person.at === "FAR";
      return <img key={person.url + i} alt="" src={person.url} onError={hideBroken} style={{
        left: (person.x ?? positions[cast.length]?.[person.at] ?? 50) + "%",
        top: (person.y ?? (far ? 91 : 97)) + "%",
        height: (person.height ?? (far ? 58.5 : 65)) + "%",
        transform: `translate(-50%,-100%) scaleX(${person.flip ? -1 : 1})`,
      }} />;
    })}
  </div>;
}

export function Balance({ goal, coins, total = 100, summary, finished }) {
  return <div className="run-balance">
    <strong><Coins size={21} /> {coins} xu</strong>
    <div><b>{goal}</b><progress value={coins} max={total} aria-label={`${coins} / ${total} xu`} /></div>
    <span>{coins} / {total} xu</span>
    {!finished && summary?.daysLeft != null && <span>{summary.daysLeft === 0 ? "Đủ xu rồi" : `Khoảng ${summary.daysLeft} ngày nữa`}</span>}
    {summary?.promises?.map((item, i) => <span key={i}>{item.label} · {item.direction === "TO_CHILD" ? "Sẽ nhận" : "Còn thiếu"} {item.amount} xu</span>)}
  </div>;
}

function Options({ run }) {
  const { question } = run.block;
  const gallery = question.options.some(option => option.picture);
  return <div className="run-question">
    <h2 aria-live="polite">{question.text}</h2>
    {gallery && question.options.length > 8 && (
      <p className="run-gallery-guide">Có {question.options.length} hình. Cuộn xuống để xem thêm ↓</p>
    )}
    <div className={gallery ? "run-options gallery" : "run-options"}>
      {question.options.map(option => <button key={option.id} type="button" disabled={!run.ready}
        aria-pressed={run.selected === option.id} onKeyDown={ignoreRepeat} onClick={() => run.choose(option.id)}>
        {option.picture && <Picture scene={option.picture} />}
        <b>{option.text}</b>
        {option.think && <small>{option.think}</small>}
        {option.price > 0 && <span>{option.price} xu </span>}
        {option.goalDelayDays > 0 && <span>lùi {option.goalDelayDays} ngày</span>}
      </button>)}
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

export default function GamePlayer({ run, name, demo }) {
  const { phase, beat, block, scene } = run;
  const home = demo ? "/dashboard/demo" : "/dashboard/kid";
  useEffect(() => {
    for (const url of block?.preload || []) new Image().src = url;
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
    <h2 role="status">{messages[phase]}</h2>
    {phase === "NOT_STARTED" && <button onClick={run.begin}>Bắt đầu</button>}
    {["NEED_GOAL","ERROR"].includes(phase) && <button onClick={run.retry}>Thử lại</button>}
    <Link to={home}>Về trang chính</Link>
  </section>;
  const asking = phase === "ASKING" || phase === "SENDING" || (paused && !beat && block.question != null);
  const finished = phase === "FINISHED";
  const day = asking ? block.day : scene?.day ?? block.day;
  return <section className="play-run">
    {paused && <Connection run={run} />}
    <div className="run-bar">
      <Link to={home} aria-label="Về trang chính"><Home /></Link>
      <strong>Ngày {day}/14 {periods[scene?.period] && `· ${periods[scene.period]}`}</strong>
      <Balance goal={demo ? "Món em thích" : block.goalName} coins={run.coins} summary={run.summary} finished={finished} />
    </div>
    <div className="run-stage">
      <Picture scene={scene} />
      {run.message && <span className="run-hint">{run.message}</span>}
      {asking ? <Options run={run} /> : beat?.type === "COINS" ?
        <strong role="status" className="run-change">{beat.amount > 0 ? "+" : ""}{beat.amount} xu {beat.label}</strong> :
        <div className="run-caption">
          <div aria-live="polite">{Object.hasOwn(names, scene?.speaker) && <b>{names[scene.speaker]}</b>}
            <p>{scene?.text}</p>
          </div>
          {!paused && beat?.voiceUrl && <SceneVoice key={block.step + ":" + run.index} src={beat.voiceUrl} />}
          {finished ? <Link to={demo ? "/register" : home}>{demo ? "Đăng ký để chơi tiếp" : "Về trang chính"}</Link> :
            <button type="button" onKeyDown={ignoreRepeat} onClick={run.advance}>Tiếp <ArrowRight size={18} /></button>}
        </div>}
    </div>
  </section>;
}
