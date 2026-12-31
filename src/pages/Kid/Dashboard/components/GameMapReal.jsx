import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Flag, LockKeyhole, Play } from "lucide-react";
import { milestones } from "../journeyStages.js";
import JourneyCelebration from "./JourneyCelebration";
import "./journey-map.css";

// Percentages measured from the upper left of each illustration.
const maps = [
  { points: [[17, 65.7], [49.1, 44.8], [81.8, 65.8]] },
  { points: [[14.7, 66], [34.7, 53.8], [65, 53.8], [85.2, 66]] },
  { points: [[14.2, 63.4], [33.7, 48.6], [65.7, 48.6], [86, 63.4]] },
  { points: [[29, 68], [50, 60.8], [71, 68]] },
];

export default function GameMap({ run, onResume }) {
  const [selected, setActive] = useState(null);
  const current = run === null ? 1 : run?.finished ? 14 : run?.day;
  const here = milestones.findIndex(stage => stage.first <= current && current <= stage.last);
  const known = here >= 0;
  const active = selected ?? Math.max(0, here);
  const stage = milestones[active];
  const map = maps[active];
  const celebrating = active === maps.length - 1 && here === active;

  return (
    <section className="journey-map" aria-label="Bản đồ 14 ngày">
      <div className="atlas-toolbar">
        <div className="atlas-tabs" role="group" aria-label="Các chặng">
          {milestones.map((item, index) => (
            <button type="button" key={item.first} aria-pressed={active === index}
              onClick={() => setActive(index)}>
              {known && (run?.finished || item.last < current) ? (
                <span className="atlas-stage-check" aria-label="Đã hoàn thành"><Check size={18} strokeWidth={4} /></span>
              ) : <span>0{index + 1}</span>}
              <div>{item.title}<small>{item.days}</small></div>
            </button>
          ))}
        </div>
        {known && (
          <button type="button" className="atlas-resume" onClick={onResume}>
            <Play size={16} /> {run === null ? "Bắt đầu" : run.finished ? "Xem lại đoạn cuối" : `Chơi tiếp · Ngày ${current}`}
          </button>
        )}
      </div>
      <div className="atlas-caption" role="status">
        {known ? <>
          <span><Check size={18} color="#26795e" /> Đã hoàn thành</span>
          <span><Flag size={16} fill="#ffe43b" color="#805000" /> Đang mở</span>
          <span><LockKeyhole size={16} /> Chưa mở</span>
          {run?.finished ? <strong>Em đã hoàn thành cả 14 ngày!</strong> : active !== here ? (
            <button type="button" onClick={() => setActive(null)}>Về ngày {current} · Chặng {here + 1}</button>
          ) : <strong>Bấm ngày {current} để {run === null ? "bắt đầu" : "chơi tiếp"}</strong>}
        </> : <span>Em có thể xem các chặng. Cần tải được tiến độ để biết ngày nào đang mở.</span>}
      </div>
      <div className="atlas-scroller">
        <div className="atlas-world" style={{ aspectRatio: "1672 / 941" }}>
          <img key={stage.map} className="atlas-background"
            src={stage.map} alt="" />
          {celebrating ? <JourneyCelebration finished={run.finished} /> : <div className="atlas-world-title" aria-live="polite">
            <span>CHẶNG {active + 1} · {stage.days}</span>
            <h2>{stage.title}</h2>
          </div>}
          {map.points.map(([x, y], index) => {
            const day = stage.first + index;
            const done = known && (run?.finished || day < current);
            const playing = !done && day === current;
            const status = done ? "complete" : playing ? "current" : known ? "locked" : "unknown";
            const label = done ? ", đã hoàn thành" : playing ? ", đang mở" : known ? ", chưa mở" : ", chưa có tiến độ";
            return (
              <button type="button" key={day} disabled={!playing}
                className={`atlas-stop ${status}`} style={{ left: x + "%", top: y + "%" }}
                title={`Ngày ${day}${label}`} aria-label={`Ngày ${day}${label}`} onClick={onResume}>
                <span className="atlas-ring" />
                {playing && <span className="atlas-here"><Flag size={14} /> {run === null ? "Bắt đầu ở đây" : "Em đang ở đây"}</span>}
                <span className="atlas-medal">
                  {day}
                  {status === "locked" && <span className="atlas-lock"><LockKeyhole size={13} /></span>}

                </span>
                {done && <span className="atlas-check"><Check strokeWidth={4} /> Đã xong</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="atlas-navigation">
        <button type="button" disabled={!active} onClick={() => setActive(active - 1)}>
          <ArrowLeft size={17} /> Chặng trước
        </button>
        <span>{stage.days} · Chặng {active + 1} / 4</span>
        <button type="button" disabled={active === maps.length - 1} onClick={() => setActive(active + 1)}>
          Chặng tiếp <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}
