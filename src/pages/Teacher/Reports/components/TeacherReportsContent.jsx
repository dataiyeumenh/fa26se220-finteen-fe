import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, MessagesSquare, UsersRound, Search, ChartBar, LockKeyhole, BookOpen } from "lucide-react";
import Picture from "../../../Kid/Dashboard/components/Picture";
import ReportFrame from "../../../LearnerReport/components/ReportFrame";

import "../class-report.css";

const series = { both:"Cả hai lần", mixed:"Tuỳ lúc", neither:"Không lần nào", unsure:"Chưa đủ dữ liệu" };
const status = { READY:"Hoàn thành", PREPARING:"Hoàn thành", NOT_STARTED:"Chưa bắt đầu", STOPPED:"Lớp đã đóng", PLAYING:"Đang chơi" };

function Shifts({ shifts }) {
  const [index, set] = useState(0);
  const shift = shifts[index] || shifts[0];
  if (!shift) return null;
  return <section className="jr-panel">
    <h2>Chỗ lớp đổi ý nhiều nhất</h2>
    <p>So sánh cùng {shift.total} em trong hai hoàn cảnh. Với lớp nhỏ, chênh lệch có thể là ngẫu nhiên. Hãy dùng ví dụ này để cùng thảo luận.</p>
    <div className="jr-tools">{shifts.map((s,i) => <button key={s.measure} aria-pressed={shift === s} onClick={() => set(i)}>{s.label}</button>)}</div>
    <div className="jr-pair">{[shift.first,shift.second].map((scene,i) =>
      <div key={shift.measure+i}>
        {scene.picture?.art && <Picture loading="lazy" scene={scene.picture}/>}
        <small>Ngày {scene.day}</small><h3>{scene.question}</h3>
        {scene.sides.map((side,j) => <div className="jr-row jr-side" key={j}>
          <span>{side.text || "Không có em chọn"}</span><b>{side.count} em</b>
        </div>)}
      </div>)}</div>
    <p className="jr-ask"><MessagesSquare size={19}/>{shift.ask}</p>
  </section>;
}

function Measures({ rows }) {
  return <section className="jr-panel">
    <h2>Cả lớp theo từng mặt</h2>
    <p>Mỗi thanh cho biết số em có cùng cách lựa chọn qua hai tình huống.</p>
    <div className="jr-legend">{Object.entries(series).map(([key,label]) =>
      <span key={key}><i className={"jr-"+key}/>{label}</span>)}</div>
    <div className="cr-measures">{rows.map(row => <div className="jr-measure" key={row.key}>
      <span>{row.label}</span>
      <div role="img" aria-label={Object.entries(series).map(([k,v]) => v+" "+row[k]+" em").join(", ")}>
        {Object.entries(series).map(([key,label]) => row[key] > 0 &&
          <b key={key} className={"jr-"+key} style={{flex:row[key]}} title={label+" · "+row[key]+" em"}>{row[key]}</b>)}
      </div>
    </div>)}</div>
  </section>;
}

const complete = state => state === "READY" || state === "PREPARING";
const fold = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");

const pageSize = 20;

function Roster({ learners, groupId }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const roster = useRef(null);
  const term = fold(search.trim());
  const rows = learners.filter(s => (!filter || (complete(s.state) ? "READY" : s.state) === filter)
    && fold(s.displayName).includes(term));
  const pages = Math.ceil(rows.length / pageSize);
  const current = Math.min(page, pages || 1);
  const start = (current - 1) * pageSize;
  const visible = rows.slice(start, start + pageSize);

  function goTo(next) {
    setPage(next);
    if (roster.current.getBoundingClientRect().top < 80) {
      roster.current.scrollIntoView({ block:"start" });
      roster.current.focus({preventScroll:true});
    }
  }

  function pagination(label) {
    return <nav className="cr-pages" aria-label={label}>
      <span role="status">{start + 1}–{start + visible.length} trong {rows.length} học sinh</span>
      <div>
        <button disabled={current === 1} onClick={() => goTo(current - 1)} aria-label="Trang trước"><ChevronLeft size={17}/></button>
        {Array.from({length:pages},(_,i) => <button key={i} aria-label={"Trang "+(i+1)}
          aria-current={current === i+1 ? "page" : undefined} onClick={() => goTo(i+1)}>{i+1}</button>)}
        <button disabled={current === pages} onClick={() => goTo(current + 1)} aria-label="Trang sau"><ChevronRight size={17}/></button>
      </div>
    </nav>;
  }

  return <section className="jr-panel cr-roster" id="jr-list" ref={roster} tabIndex={-1} aria-label="Danh sách học sinh">
    <div className="jr-row">
      <h2>Danh sách học sinh <span>{learners.length}</span></h2>
      <div className="cr-filters">
        <label><Search size={17}/><input type="search" aria-label="Tìm học sinh" placeholder="Tìm theo tên"
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/></label>
        <select value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }} aria-label="Lọc theo tiến độ">
          <option value="">Tất cả tiến độ</option>
          {["READY","PLAYING","NOT_STARTED","STOPPED"].map(key =>
            <option key={key} value={key}>{status[key]}</option>)}
        </select>
      </div>
    </div>
    {pages > 1 && pagination("Phân trang đầu danh sách")}
    {!rows.length ? <p role="status">{learners.length ? "Không tìm thấy học sinh phù hợp." : "Lớp chưa có học sinh."}</p> :
      <table className="cr-table" aria-label="Tiến độ học sinh">
        <thead><tr><th>STT</th><th>Họ và tên</th><th>Tiến độ</th><th>Chi tiết</th></tr></thead>
        <tbody>{visible.map((s,i) => {
          const done = complete(s.state);
          const initials = s.displayName.trim().split(/\s+/).slice(-2).map(word => word[0]).join("").toUpperCase();
          return <tr key={s.slotId} className="jr-student" data-state={done ? "READY" : s.state}>
            <td>{start+i+1}</td>
            <th scope="row"><div><span className="cr-avatar" aria-hidden="true">{initials}</span>{s.displayName}</div></th>
            <td><span className="cr-status">{s.state === "PLAYING" ? "Đang chơi · Ngày "+s.day+"/14" : status[s.state]}</span></td>
            <td><Link to={"/dashboard/learners/"+encodeURIComponent(s.slotId)+"?group="+encodeURIComponent(groupId)}
              aria-label={(done ? "Xem báo cáo của " : "Xem tiến độ của ")+s.displayName}>
              {done ? "Xem báo cáo" : "Xem tiến độ"}<ChevronRight size={16}/></Link></td>
          </tr>;
        })}</tbody>
      </table>}
    {pages > 1 && pagination("Phân trang cuối danh sách")}
  </section>;
}

export function ClassReport({ data, groupId, closed }) {
  const [tab, setTab] = useState("list");
  const { finished, playing, notStarted } = data.progress;
  const waiting = data.state === "WAITING" || finished < 5;
  const learners = data.learners || [];
  const total = finished + playing + notStarted;
  const pct = n => total ? n * 100 / total : 0;
  const tabs = [
    ["list","Học sinh", UsersRound],
    ...(!waiting && data.measures?.length ? [["measures","Từng mặt hành vi", ChartBar]] : []),
    ...(!waiting && data.shifts?.length ? [["shifts","So sánh tình huống", MessagesSquare]] : []),
  ];
  const active = tabs.some(([id]) => tab === id) ? tab : "list";
  return <>
    <div className="cr-top">
      <section className="jr-class">
        <h2>Hành trình 14 ngày</h2>
        <div className="cr-progress">
          <div className="cr-ring" style={{"--done":pct(finished)+"%","--sum":pct(finished+playing)+"%"}}>
            <div><strong>{total}</strong>học sinh</div>
          </div>
          <div className="cr-counts">
            <p>Hoàn thành <strong>{finished}</strong></p>
            <p>Đang chơi <strong>{playing}</strong></p>
            <p>Chưa bắt đầu <strong>{notStarted}</strong></p>
          </div>
        </div>
      </section>
      <section className="cr-banner">
        {waiting ? <>
          <small><LockKeyhole size={15}/> Thống kê lớp</small>
          <h2>{closed || total < 5 || finished >= 5 ? "Cần 5 em hoàn thành" : "Cần thêm "+(5-finished)+" em hoàn thành"}</h2>
          <p>Thống kê chung hiển thị khi có ít nhất 5 em chơi xong. Thầy cô có thể xem riêng báo cáo của từng em đã hoàn thành.</p>
        </> : <>
          <small><BookOpen size={16}/> Nhận xét chung</small>
          <p>{data.overall?.text || "Xem lựa chọn của lớp qua từng tình huống."}</p>
          {data.overall?.basedOn != null && <span>Viết lúc có {data.overall.basedOn} em chơi xong</span>}
        </>}
      </section>
    </div>
    {tabs.length > 1 && <div className="jr-categories" role="group" aria-label="Nội dung báo cáo lớp">
      {tabs.map(([id,label,Icon]) => <button key={id} aria-pressed={id===active} onClick={() => setTab(id)}><Icon size={18}/>{label}</button>)}
    </div>}
    <div hidden={active!=="list"}><Roster learners={learners} groupId={groupId}/></div>
    {!waiting && !!data.measures?.length && <div hidden={active!=="measures"}><Measures rows={data.measures}/></div>}
    {active==="shifts" && <Shifts shifts={data.shifts}/>}
  </>;
}

export default function TeacherReportsContent({ reportState }) {
  const { detail, group } = reportState || {};
  return <ReportFrame teacher state={reportState}>
    {group && detail?.data && <ClassReport key={group.id} data={detail.data} groupId={group.id} closed={!!group.closedAt}/>}
  </ReportFrame>;
}
