import { Link } from "react-router-dom";
import { loadWallet } from "./api/runApi";
import { useJourney } from "./hooks/useJourney";
import { useState } from "react";
import "./components/play-run.css";
import "./wallet.css";

export default function KidWallet() {
  const { run: wallet, loading, error, retry } = useJourney(loadWallet);
  if (loading) return <p role="status">Đang mở ví…</p>;
  if (error) return <div role="alert">{error} <button className="ws-btn" onClick={retry}>Thử lại</button></div>;
  if (!wallet) return <div className="run-notice">Ví của em sẽ mở khi bắt đầu hành trình. <Link className="ws-btn primary" to="/dashboard/kid/play">Bắt đầu</Link></div>;
  return <WalletDetails wallet={wallet} />;
}

const filters = ["Tất cả", "Nhận xu", "Chi xu"];

export function WalletDetails({ wallet }) {
  const [filter, setFilter] = useState(0);
  const { coins, goalCoins = 100, daysLeft, finished, promises, lines } = wallet;
  const rows = (lines ?? []).filter(({ amount }) => filter === 0 || (filter === 1 ? amount > 0 : amount < 0));
  return <section className="kid-wallet">
    <header className="kw-cover">
      <img alt="" src="/images/finteen-v2/chapter-02/asset-mini-game/savings-race/piggy-bank-vietnam-2d.webp" />
      <h1>Ví xu của em <span>Ngày {finished ? 14 : wallet.day}/14</span></h1>
      <strong>{coins} xu</strong>
      <div className="kw-goal">
        <div><b>{wallet.goalName || "Mục tiêu của em"}</b><span>{coins} / {goalCoins} xu</span></div>
        <progress aria-label="Tiến độ tiết kiệm" max={goalCoins} value={coins} />
        {coins >= goalCoins ? "Em đã đủ xu rồi!" : <>Còn {goalCoins - coins} xu nữa
          {!finished && daysLeft > 0 && <> · Khoảng {daysLeft} ngày nữa</>}</>}
      </div>
    </header>
    {!!promises?.length && <aside className="kw-reminders">
      <h2>Khoản đã hẹn</h2>
      {promises.map((item,i) => <div key={i}><span>{item.label}</span>
        <b>{item.direction === "TO_CHILD" ? "Sẽ nhận" : "Còn thiếu"} {item.amount} xu</b></div>)}
    </aside>}
    <div className="kw-ledger">
      <div className="kw-toolbar">
        <h2>Sổ thu chi</h2>
        <div role="group" aria-label="Lọc thu chi">{filters.map((label,i) =>
          <button type="button" key={label} aria-pressed={filter === i} onClick={() => setFilter(i)}>{label}</button>)}</div>
      </div>
      {rows.length ? <table aria-label="Lịch sử thu chi">
        <thead><tr><th>Ngày</th><th>Khoản thu chi</th><th>Thay đổi</th><th>Số dư</th></tr></thead>
        <tbody>{rows.map((line,i) => <tr key={i}><td>{line.day}</td>
          <td>{line.label || line.title || (line.amount > 0 ? "Nhận xu" : "Chi xu")}
            {line.label && line.title && line.title !== line.label && <small>{line.title}</small>}
          </td>
          <td className={line.amount > 0 ? "kw-in" : line.amount < 0 ? "kw-out" : ""}>{line.amount > 0 ? "+" : ""}{line.amount} xu</td>
          <td>{line.balanceAfter} xu</td></tr>)}</tbody>
      </table> : <p role="status">{["Chưa có khoản thu chi nào.", "Em chưa nhận xu lần nào.", "Em chưa chi xu lần nào."][filter]}</p>}
    </div>
  </section>;
}
