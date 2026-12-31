import { useNavigate } from "react-router-dom";
import { useJourney } from "./hooks/useJourney";
import GameMap from "./components/GameMapReal";

export default function KidLessons() {
  const navigate = useNavigate();
  const { run, completed, error, retry, loading } = useJourney();
  const resume = () => navigate("/dashboard/kid/play");
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="journey-page-heading text-2xl font-extrabold">Hành trình mùa hè</h1>
        {run && <div className="journey-overall">
          <span>Đã hoàn thành {completed}/14 ngày</span>
          <div className="journey-overall-track" role="progressbar" aria-label="Ngày đã hoàn thành"
            aria-valuenow={completed} aria-valuemin={0} aria-valuemax={14}>
            <i style={{ width: `${completed / 14 * 100}%` }} />
          </div>
        </div>}
        {error && <div role="alert">{error} <button className="ws-btn" onClick={retry}>Thử lại</button></div>}
        {loading && <span role="status">Đang tải tiến độ…</span>}
      </div>
      <GameMap run={run} onResume={resume} />
    </div>
  );
}
