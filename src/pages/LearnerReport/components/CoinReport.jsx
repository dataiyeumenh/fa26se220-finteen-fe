import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import useLearnerReport from "../hooks/useLearnerReport";
import "./coins.css";

function valid(coins) {
  return coins?.goal > 0 && Array.isArray(coins.days) && coins.days.length === 14 &&
    coins.days.every((d,i) => d?.day === i+1 && [d.in,d.out,d.end].every(Number.isFinite) && (d.lines == null || Array.isArray(d.lines)));
}

function Trend({ days, max }) {
  const id = useId();
  const points = days.map((d,i) => [i*50+25, 160-160*d.end/max]);
  const line = points.map(([x,y],i) => i
    ? `C${x-25} ${points[i-1][1]} ${x-25} ${y} ${x} ${y}` : `M${x} ${y}`).join(" ");
  return <svg aria-hidden="true" viewBox="0 0 700 160" preserveAspectRatio="none">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#29b793" stopOpacity=".28"/><stop offset="1" stopColor="#29b793" stopOpacity=".02"/>
    </linearGradient></defs>
    <path d={line+" L675 160 H25 Z"} fill={"url(#"+id+")"}/>
    <path d={line} fill="none" stroke="#118069" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
  </svg>;
}

function Chart({ coins, selected, select }) {
  const scroll = useRef(null);
  useEffect(() => {
    const box = scroll.current;
    const button = box.querySelector('[aria-pressed="true"]');
    const center = () => {
      const x = button.getBoundingClientRect().left + button.getBoundingClientRect().width / 2;
      box.scrollLeft += x - box.getBoundingClientRect().left - box.clientWidth / 2;
    };
    const observer = new ResizeObserver(center);
    observer.observe(box);
    return () => observer.disconnect();
  }, [selected]);

  const { days, goal } = coins;
  const peak = Math.max(goal, ...days.map(d => d.end)) * 1.08;
  const x = i => 62 + i * 55.5;
  const y = value => 262 - value / peak * 240;
  const current = days[selected - 1];
  const step = Math.max(1, Math.ceil(peak / 5 / 5) * 5);
  const ticks = Array.from({ length: Math.ceil(peak / step) }, (_, i) => i * step)
    .filter(v => Math.abs(y(v) - y(goal)) > 14);

  return <div className="coin-scroll" ref={scroll}>
    <svg className="coin-plot" viewBox="0 0 812 300" role="group" aria-label="Số xu cuối mỗi ngày">
      {ticks.map(v => <g key={v}>
        <line x1="34" x2="812" y1={y(v)} y2={y(v)} stroke="#e5e8ec"/>
        <text x="26" y={y(v)+4} textAnchor="end">{v}</text>
      </g>)}
      {days.map((d,i) => <g key={d.day} role="button" tabIndex={0} aria-pressed={selected===d.day}
        aria-label={`Ngày ${d.day}, cuối ngày còn ${d.end} xu`}
        onClick={() => select(d.day)} onKeyDown={event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select(d.day);
          }
        }}>
        <rect x={x(i)-27} y="6" width="54" height="288" rx="6"/>
        <text x={x(i)} y="284" textAnchor="middle">{d.day}</text>
      </g>)}
      <g pointerEvents="none">
        <line x1="34" x2="812" y1={y(goal)} y2={y(goal)} stroke="#57606a" strokeDasharray="5 4"/>
        <text x="38" y={y(goal)-6}>Món mục tiêu: {goal} xu</text>
        <polyline points={days.map((d,i) => x(i)+","+y(d.end)).join(" ")} fill="none" stroke="#2a78d6" strokeWidth="2"/>
        {days.map((d,i) => <circle key={d.day} cx={x(i)} cy={y(d.end)} r="5" fill="#2a78d6" stroke="white" strokeWidth="2"/>)}
        <text className="coin-value" x={x(selected-1)} y={y(current.end)+(y(current.end)>238 ? -14 : 24)}
          textAnchor="middle">{current.end} xu</text>
      </g>
    </svg>
  </div>;
}

export function CoinReport({ coins, family }) {
  const title = family ? "Xu của con qua 14 ngày" : "Xu qua 14 ngày";
  const [selected, select] = useState(8);
  if (!valid(coins)) return <section className="jr-panel" id="jr-coins">
    <h2>{title}</h2>
    <p>{coins == null
      ? "Báo cáo này chưa có dữ liệu xu theo ngày để vẽ biểu đồ."
      : "Dữ liệu xu của 14 ngày chưa đầy đủ nên chưa thể hiển thị biểu đồ."}</p>
  </section>;
  const day = coins.days[selected-1];
  const sum = key => coins.days.reduce((total,d) => total+d[key],0);
  return <section className="jr-panel coin-report" id="jr-coins">
    <header><h2>{title}</h2><p>Bấm vào một ngày để xem các khoản xu hôm đó.</p></header>
    <Chart coins={coins} selected={selected} select={select}/>
    <div className="coin-detail" aria-live="polite">
      <h3>Ngày {day.day}</h3>
      <p>Vào {day.in} xu, ra {day.out} xu, cuối ngày còn {day.end} xu</p>
      <ul>{day.lines?.length ? day.lines.map((line,i) =>
        <li key={i}><span>{line.label || line.title}
          {line.label && line.title && <small>{line.title}</small>}</span>
          <b>{line.amount > 0 ? "+" : line.amount < 0 ? "−" : ""}{Math.abs(line.amount)} xu</b>
        </li>) : <li>Ngày này không có thay đổi số xu.</li>}</ul>
    </div>
    <details><summary>Tổng kết 14 ngày</summary>
      <p>Vào {sum("in")} xu, ra {sum("out")} xu, cuối hành trình còn {coins.days[13].end} xu.</p>
      <p>Xu vào và ra bao gồm cả khoản cho mượn và khoản được trả lại.</p>
    </details>
  </section>;
}

export function CoinSummary({ slot, groupId }) {
  const { data } = useLearnerReport(slot.id);
  if (!["READY","PREPARING"].includes(data?.state) || !valid(data.coins)) return null;
  const { goal, days } = data.coins;
  const end = days[13].end;
  return <section className="coin-summary">
    <div><b>{slot.displayName} · Sau 14 ngày</b>
      <p><strong>{end} xu</strong> / Mục tiêu {goal} xu</p>
      <progress aria-label="Tiến độ mục tiêu" value={end} max={goal}/>
    </div>
    <Trend days={days} max={Math.max(goal,...days.map(d => d.end))}/>
    <Link to={"/dashboard/reports?"+new URLSearchParams({group:groupId,slot:slot.id})}>Xem báo cáo chi tiết <ArrowUpRight size={17}/></Link>
  </section>;
}
