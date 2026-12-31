import { CoinReport } from "./CoinReport";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Coins, MessagesSquare, Moon, Sun, X } from "lucide-react";
import Picture from "../../Kid/Dashboard/components/Picture";
import { Result } from "./ReportFrame";

const sections = { TRAITS:"Những nét rõ nhất", STRENGTHS:"Điểm mạnh", WATCH:"Nên để ý thêm",
  DEPENDS:"Tuỳ lúc", UNSURE:"Chưa đủ để kết luận" };
const reasons = { NOT_MET:"Chưa gặp tình huống này.", NOT_SCORED:"Lựa chọn chưa thể hiện rõ nét này.",
  FORCED:"Thiếu xu nên không tính.", FAST:"Bấm quá nhanh nên không tính." };
const periods = { MORNING:"Sáng", NOON:"Trưa", AFTERNOON:"Chiều", EVENING:"Tối", NIGHT:"Tối" };
const when = card => [periods[card.period], "ngày " + card.day].filter(Boolean).join(" ");

function Evidence({ items, initial, close }) {
  const ref = useRef(null);
  const [index, setIndex] = useState(initial);
  const card = items[index];
  const Light = periods[card.period] === "Tối" ? Moon : Sun;
  const hasBalance = card.coinsBefore != null && card.coinsAfter != null;
  function move(step) {
    setIndex(index + step);
    ref.current.scrollTop = 0;
  }
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="jr-dialog" ref={ref} onCancel={close} aria-labelledby="jr-scene-day"
    onClick={e => { if (e.target === ref.current) close(); }}>
    <div>
      <header>
        <h2 id="jr-scene-day" aria-live="polite"><Light size={22}/>{when(card)}</h2>
        {items.length > 1 && <div className="jr-scene-nav">
          <button aria-label="Cảnh trước" disabled={!index} onClick={() => move(-1)}><ChevronLeft size={19}/></button>
          <span>{index + 1} / {items.length}</span>
          <button aria-label="Cảnh sau" disabled={index === items.length - 1} onClick={() => move(1)}><ChevronRight size={19}/></button>
        </div>}
        <button aria-label="Đóng" onClick={close}><X size={20}/></button>
      </header>
      <div className="jr-scene-body" key={card.id}>
        <div className="jr-scene-story">
          {card.picture?.art && <Picture scene={card.picture}/>}
          <div>{(card.story?.length ? card.story : [card.line]).map((line,i) => <p key={i}>{line}</p>)}</div>
        </div>
        <div className="jr-scene-info">
          <div className="jr-answer">
            <small>Lựa chọn lúc đó</small><h3>{card.chosen}</h3>
            {card.extent && <p>{card.extent}</p>}
            {hasBalance && <div className="jr-scene-balance"><Coins size={20}/>
              {card.coinsBefore === card.coinsAfter ? `Số dư giữ nguyên · ${card.coinsAfter} xu` :
                `Số dư từ ${card.coinsBefore} xu → ${card.coinsAfter} xu`}
            </div>}
          </div>
          {card.skipped && <p>{reasons[card.skipped]}</p>}
          {!!card.others?.length && <div><small>Lựa chọn khác</small><p>{card.others.join(" · ")}</p></div>}
          {!!card.notEnoughCoins?.length && <div><small>Không đủ xu để chọn</small><p>{card.notEnoughCoins.join(" · ")}</p></div>}
          {!!card.after?.length && <div className="jr-scene-after">
            <h3><BookOpen size={19}/>Chuyện sau đó</h3>
            {card.after.map((line,i) => <p key={i}>{line}</p>)}
          </div>}
        </div>
      </div>
    </div>
  </dialog>;
}

function Ask({ text }) {
  return text && <p className="jr-ask"><MessagesSquare size={19}/>{text}</p>;
}

export function Report({ data, family }) {
  const [selected, select] = useState(null);
  const [category, setCategory] = useState(null);
  const cards = new Map(data.cards?.map(c => [c.id,c]));
  const memory = data.remembered;
  const ready = ["READY","PREPARING"].includes(data.state);
  const messages = { NOT_STARTED:"Chưa bắt đầu", PLAYING:`Đang ở ngày ${data.day}/14. Chơi xong sẽ có báo cáo.`,
    STOPPED:"Lớp đã đóng, em chưa chơi xong nên không có báo cáo." };
  function evidence(ids) {
    const items = ids?.map(id => cards.get(id)).filter(Boolean);
    return items?.length ? <div className="jr-evidence">{items.map((c,initial) =>
      <button key={c.id} onClick={() => select({items,initial})} aria-haspopup="dialog">
        {c.picture?.art && <Picture loading="lazy" scene={c.picture}/>}
        <span><small>{when(c)} <ArrowUpRight size={15}/></small>{c.line || c.chosen}
          {c.skipped && <em>{reasons[c.skipped]}</em>}</span>
      </button>)}</div> : null;
  }
  const groups = Object.entries(sections).map(([type,label]) => ({
    type,label, items:data.sections?.find(s => s.type === type)?.items || []
  })).filter(s => s.items.length);
  const hasTraits = groups.some(g => g.type === "TRAITS");
  if (memory) groups.push({ type:"MEMORY", label:"Chuyện nhớ nhất", items:[] });
  const active = groups.find(g => g.type === category) || groups[0];
  return <>
    <section className="jr-cover">
      <small>{ready ? "Hoàn thành 14 ngày" : "Hành trình 14 ngày"}{ready && data.finishedAt && " · " + new Date(data.finishedAt).toLocaleDateString("vi-VN")}</small>
      <h2>{data.learner?.displayName}</h2>
      <p>{ready ? data.overall?.text : messages[data.state]}</p>
    </section>
    {ready && <>
      <CoinReport coins={data.coins} family={family}/>
      {!!data.overall?.cards?.length && <section className="jr-panel">
        <div className="jr-row"><h2>Xem lại các lựa chọn</h2><span>Mở từng cảnh để xem lời thoại và kết quả</span></div>{evidence(data.overall.cards)}
      </section>}
      <section className="jr-reader">
        <div className="jr-row">
          <h2>Nhận xét theo từng mặt</h2>
          {!hasTraits && <span>Chưa có nét nào nổi hẳn</span>}
        </div>
        {active && <>
          <div className="jr-categories" role="group" aria-label="Nhóm nhận xét">
            {groups.map(g => <button key={g.type} aria-pressed={g === active}
              onClick={() => setCategory(g.type)}>
              {g.label}{g.items.length > 0 && <b>{g.items.length}</b>}
            </button>)}
          </div>
          <div className="jr-findings" key={active.type} aria-label={active.label} role="group">
            {active.items.map(item => <article key={item.measure}>
              <div className="jr-copy">
                {item.title ? <><small>{item.label}</small><h3>{item.title}</h3></> : <h3>{item.label}</h3>}
                {item.text && <p>{item.text}</p>}
                {item.reason && <p>{reasons[item.reason]}</p>}
              </div>
              {evidence(item.cards)}
              <Ask text={item.ask}/>
            </article>)}
            {active.type === "MEMORY" && <article>
              <div className="jr-copy">
                <h3>Chuyện nhớ nhất</h3>
                <p>{memory.again === "DIFFERENT" ? "Nếu được chọn lại, em muốn làm khác." : "Nếu được chọn lại, em vẫn muốn làm như vậy."}</p>
              </div>
              {evidence([memory.card])}
              <Ask text={memory.ask}/>
            </article>}
          </div>
        </>}
      </section>
      {selected && <Evidence {...selected} close={() => select(null)}/>}
    </>}
  </>;
}

export default function LearnerReportContent({ reportState }) {
  const [params] = useSearchParams();
  const group = params.get("group");
  return <div className="jr">
    <Link to={group ? "/dashboard/reports?group="+encodeURIComponent(group) : "/dashboard/learners"}>
      <ArrowLeft size={17}/>{group ? "Báo cáo lớp" : "Danh sách hồ sơ"}</Link>
    <Result resource={reportState}>{reportState.data &&
      <Report data={reportState.data} key={reportState.data.learner?.slotId}/>}</Result>
  </div>;
}
