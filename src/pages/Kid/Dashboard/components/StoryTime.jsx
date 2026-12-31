import { milestones } from "../journeyStages.js";
import "./story-time.css";


export function StoryTime({ change }) {
  const { from, day, period, duration } = change;
  const stage = milestones.find(item => day >= item.first && day <= item.last);
  const night = period === "Tối";
  return <div className="summer-time" role="status" style={{ "--duration": duration + "ms" }}>
    {from ? <div className="summer-desk">
      <div className="summer-book">
        <div className="summer-page past" aria-hidden="true">
          Ngày {from}<b>✓ Hoàn thành</b>
        </div>
        <div className="summer-page current">
          <strong>Ngày {day}</strong>
          <span>{period ? "Buổi " + period.toLowerCase() : "Ngày mới"}</span>
          <div className="summer-dots" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => <i key={i} className={i < from ? "done" : i === day - 1 ? "today" : ""} />)}
          </div>
        </div>
        <div className="summer-page future">
          <img src={stage?.map || "/images/map/sky.webp"} alt="" />
          <small>{stage?.title}</small>
        </div>
        <div className="summer-leaf" aria-hidden="true"><i /></div>
      </div>
    </div> : <div className={"summer-sky" + (night ? " dusk" : "")}>
      <div className="summer-orbit" aria-hidden="true" />
      {night && Array.from({ length: 26 }, (_, i) => <i key={i} aria-hidden="true"
        style={{ left: (i * 37 % 96 + 2) + "%", top: (i * 17 % 62 + 3) + "%", animationDelay: i * 17 + "ms" }}>✦</i>)}
      <div className="summer-title">Buổi {period.toLowerCase()}<small>Ngày {day}</small></div>
    </div>}
  </div>;
}
