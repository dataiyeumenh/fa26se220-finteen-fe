import { BookOpen, Wallet, Map, Play, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useJourney } from "./hooks/useJourney";
import "./kid-home.css";
import { milestones } from "./journeyStages.js";

export default function KidDashboard() {
  const dashboard = useJourney();
  const navigate = useNavigate();
  const progress = Math.round(dashboard.completed / 14 * 100);
  const continueJourney = () => navigate("/dashboard/kid/play");

  return (
    <div className="kid-home">
      <section className="kid-home-hero" aria-labelledby="kid-home-title">
        <div className="kid-home-mission">
          <img src="/images/home-new/student-festival-wide.webp" alt="Bé, Nam và Minh đi qua sân nhà văn hóa trong ngày hội" width="1672" height="941" fetchPriority="high" />
          <div className="kid-home-mission-copy">
            <h1 id="kid-home-title">Chào {dashboard.user?.name || "em"}!</h1>
            <div className="kid-home-current">
              <span className="kid-home-current-icon"><BookOpen /></span>
              <div>
                <strong>Việc tiếp theo</strong>
                <p role="status">{dashboard.loading ? "Đang tải tiến độ…" : dashboard.error || (dashboard.run?.finished ? "Em đã hoàn thành cả 14 ngày!" : dashboard.run ? "Ngày " + dashboard.run.day + " trong hành trình 14 ngày" : "Cùng Bé khám phá 14 ngày hè.")}</p>
              </div>
            </div>
            <div className="kid-home-actions">
              <button className="kid-home-primary" type="button" disabled={dashboard.loading} onClick={dashboard.error ? dashboard.retry : continueJourney}>
                {dashboard.error ? <><RefreshCw /> Thử lại</> : <><Play /> {dashboard.loading ? "Đang tải…" : dashboard.label}</>}
              </button>
              <button className="kid-home-secondary" type="button" onClick={() => navigate("/dashboard/kid/lessons")}>
                <Map /> Xem bản đồ
              </button>
            </div>
          </div>
        </div>
        <aside className="kid-home-progress" aria-label="Tiến độ của em">
          {dashboard.run != null && (
            <>
              <div className="kid-home-progress-item">
                <span><BookOpen /></span>
                <div>
                  <strong>{progress}%</strong><small>{dashboard.completed}/14 ngày hoàn thành</small>
                  <div className="kid-home-progress-bar"><i style={{ width: `${progress}%` }} /></div>
                </div>
              </div>
            </>
          )}
          <button type="button" className="kid-home-progress-item" onClick={() => navigate("/dashboard/kid/wallet")}><span><Wallet /></span><div><strong>Ví xu</strong><small>Xem mục tiêu và thu chi</small></div></button>
        </aside>
      </section>
      <section className="kid-home-curriculum" aria-labelledby="curriculum-title">
        <header>
          <div><h2 id="curriculum-title">Những mốc trong kỳ nghỉ hè</h2></div>
        </header>
        <div className="kid-home-curriculum-grid">
          {milestones.map(({ days, title, image }) => (
            <article key={days}>
              <div className="kid-home-curriculum-image"><img src={image} alt="" loading="lazy" decoding="async" /></div>
              <div className="kid-home-curriculum-copy">
                <p>{days}</p>
                <h3>{title}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
