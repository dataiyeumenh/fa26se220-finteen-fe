import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import "../reports.css";

export function Result({ resource, children }) {
  if (resource.loading) return <p className="jr-panel" role="status">Đang tải báo cáo…</p>;
  if (resource.error) return <div role="alert" className="jr-panel">{resource.error} <button onClick={resource.refresh}>Thử lại</button></div>;
  return children;
}

export default function ReportFrame({ state, teacher, children, onRefresh }) {
  const [, setParams] = useSearchParams();
  if (!state || state.loading) return <p role="status" className="jr-panel">Đang tải báo cáo…</p>;
  const { choices, group, groups, detail } = state;
  if (!groups || !detail || !Array.isArray(choices)) {
    return <div className="jr"><div role="alert" className="jr-panel">
      {state.error || "Chưa mở được báo cáo. Vui lòng tải lại trang."}
      <button onClick={() => window.location.reload()}>Tải lại trang</button>
    </div></div>;
  }
  return <div className={teacher ? "jr cr" : "jr"}>
    <header className="jr-row">
      <h1>{teacher ? "Báo cáo lớp" : "Hành trình của con"}</h1>
      <div className="jr-tools">
        {group && <select aria-label={teacher ? "Chọn lớp" : "Chọn gia đình"} value={group.id}
          onChange={e => setParams({group:e.target.value})}>
          {choices.map(g => <option key={g.id} value={g.id}>{g.name}{g.closedAt ? " (đã đóng)" : ""}</option>)}
        </select>}
        <button onClick={() => { groups.refresh(); detail.refresh(); onRefresh?.(); }}><RefreshCw size={16}/> Làm mới</button>
      </div>
    </header>
    <Result resource={groups}>
      {!group ? <p className="jr-panel">Chưa có {teacher ? "lớp học" : "nhóm gia đình"}. <Link to={teacher ? "/dashboard/groups" : "/dashboard/learners"}>Thiết lập ngay</Link></p>
        : <Result resource={detail}>{detail.data && children}</Result>}
    </Result>
  </div>;
}
