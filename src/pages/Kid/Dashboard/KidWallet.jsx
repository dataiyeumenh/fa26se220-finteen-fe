import { Link } from "react-router-dom";
import { loadWallet } from "./api/runApi";
import { useJourney } from "./hooks/useJourney";
import { Balance } from "./components/GamePlayer";

export default function KidWallet() {
  const { run: wallet, loading, error, retry } = useJourney(loadWallet);
  if (loading) return <p role="status">Đang mở ví…</p>;
  if (error) return <div role="alert">{error} <button className="ws-btn" onClick={retry}>Thử lại</button></div>;
  if (!wallet) return <div className="run-notice">Ví của em sẽ mở khi bắt đầu hành trình. <Link className="ws-btn primary" to="/dashboard/kid/play">Bắt đầu</Link></div>;
  return <section className="run-wallet">
    <h1>Ví xu · Ngày {wallet.day}/14</h1>
    <Balance goal={wallet.goalName} coins={wallet.coins} total={wallet.goalCoins} summary={wallet} finished={wallet.finished} />
    {wallet.lines?.length ? <table>
      <thead><tr><th>Ngày</th><th>Khoản thu chi</th><th>Thay đổi</th><th>Số dư</th></tr></thead>
      <tbody>{wallet.lines.map((line,i) => <tr key={i}><td>{line.day}</td><td>{line.label || (line.amount > 0 ? "Nhận xu" : "Chi xu")}</td>
        <td>{line.amount > 0 ? "+" : ""}{line.amount} xu</td><td>{line.balanceAfter} xu</td></tr>)}</tbody>
    </table> : <p>Chưa có khoản thu chi nào.</p>}
  </section>;
}
