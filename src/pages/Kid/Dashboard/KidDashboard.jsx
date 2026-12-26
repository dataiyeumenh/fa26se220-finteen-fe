import { useState } from "react";
import { BookOpen, Flame, Lightbulb, Map, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useKidDashboard from "./hooks/useKidDashboard.js";
import "./kid-home.css";

const milestones = [
  { days: "Ngày 1–3", title: "Những đồng xu đầu tiên", image: "day-01-packing.png", description: "Cùng Bé phụ quán, kiếm tiền công và cân nhắc trước khi tiêu xu." },
  { days: "Ngày 4–8", title: "Lời hứa và tiền của người khác", image: "day-04.png", description: "Giữ lời hẹn trả tiền và xử lý khi nhận nhầm tiền thừa." },
  { days: "Ngày 9–13", title: "Cân nhắc trước khi quyết định", image: "day-10.png", description: "Cân nhắc giá tiền, món đồ đang thịnh hành và những lời rao giá rẻ." },
  { days: "Ngày 14", title: "Ngày hội ở nhà văn hóa", image: "day-14-festival.png", description: "Cùng Bé quyết định sẽ làm gì với số xu đã dành dụm." },
];

export default function KidDashboard() {
  const dashboard = useKidDashboard();
  const navigate = useNavigate();
  const [changeAnswer, setChangeAnswer] = useState(null);
  const progress = dashboard.totalChapters
    ? Math.round((dashboard.completedChapters / dashboard.totalChapters) * 100)
    : 0;
  const requiredPostTest = dashboard.postTestRequired;

  function continueJourney() {
    if (requiredPostTest?.quizId) {
      const quiz = { id: requiredPostTest.quizId, chapter: requiredPostTest.chapter, kind: "POST_TEST" };
      navigate(`/dashboard/kid/quiz/${quiz.id}`, { state: { quiz } });
      return;
    }
    const chapter = String(dashboard.continueChapter ?? "").match(/\d+/)?.[0] || "1";
    navigate(`/dashboard/kid/play?chapter=${chapter}`);
  }

  if (dashboard.loading) return <div className="kid-home-state">Đang chuẩn bị hành trình của em…</div>;
  if (dashboard.error) return <div className="kid-home-state is-error" role="alert"><strong>Chưa tải được hành trình.</strong><span>{dashboard.error}</span><button type="button" onClick={dashboard.refresh}>Thử lại</button></div>;

  return (
    <div className="kid-home">
      <section className="kid-home-hero" aria-labelledby="kid-home-title">
        <div className="kid-home-mission">
          <img src="/images/home-new/student-festival-wide.png" alt="Bé, Nam và Minh đi qua sân nhà văn hóa trong ngày hội" width="1672" height="941" fetchPriority="high" />
          <div className="kid-home-mission-copy">
            <h1 id="kid-home-title">Chào {dashboard.user?.name || "em"}!</h1>
            <div className="kid-home-current">
              <span className="kid-home-current-icon"><BookOpen /></span>
              <div>
                <strong>Việc tiếp theo</strong>
                <p>{requiredPostTest?.quizId ? "Hoàn thành bài trắc nghiệm để tiếp tục hành trình." : "Tiếp tục hành trình 14 ngày cùng Bé."}</p>
              </div>
            </div>
            <div className="kid-home-actions">
              <button className="kid-home-primary" type="button" onClick={continueJourney}>
                <Play /> {requiredPostTest?.quizId ? "Làm bài trắc nghiệm" : "Chơi tiếp"}
              </button>
              <button className="kid-home-secondary" type="button" onClick={() => navigate("/dashboard/kid/lessons")}>
                <Map /> Xem bản đồ
              </button>
            </div>
          </div>
        </div>
        <aside className="kid-home-progress" aria-label="Tiến độ của em">
          {dashboard.totalChapters > 0 && (
            <>
              <div className="kid-home-progress-item">
                <span><BookOpen /></span>
                <div>
                  <strong>{progress}%</strong><small>Nội dung đã hoàn thành</small>
                  <div className="kid-home-progress-bar"><i style={{ width: `${progress}%` }} /></div>
                </div>
              </div>
            </>
          )}
          <div className="kid-home-progress-item">
            <span className="is-fire"><Flame /></span>
            <div><strong>{dashboard.streak} ngày liên tiếp</strong><small>Chuỗi ngày học</small></div>
          </div>
        </aside>
      </section>
      <section className="kid-home-curriculum" aria-labelledby="curriculum-title">
        <header>
          <div><h2 id="curriculum-title">Những mốc trong kỳ nghỉ hè</h2><p>Từ những đồng xu đầu tiên đến ngày hội khu phố.</p></div>
        </header>
        <div className="kid-home-curriculum-grid">
          {milestones.map(({ days, title, image, description }) => (
            <article key={days}>
              <div className="kid-home-curriculum-image"><img src={`/images/home-new/${image}`} alt="" loading="lazy" decoding="async" /></div>
              <div className="kid-home-curriculum-copy">
                <p>{days}</p>
                <h3>{title}</h3>
                <div>{description}</div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="kid-home-quick-question" aria-labelledby="quick-question-title">
        <div>
          <Lightbulb aria-hidden="true" />
          <h2 id="quick-question-title">Nếu được trả thừa 5 xu, em sẽ làm gì?</h2>
          <p>Cô bán hàng vừa đưa em tiền thừa. Đếm lại, em thấy mình nhận dư 5 xu.</p>
        </div>
        <div>
          <div className="kid-home-question-options" role="group" aria-label="Chọn cách xử lý">
            <button type="button" aria-pressed={changeAnswer === "return"} onClick={() => setChangeAnswer("return")}>Báo cô và trả lại</button>
            <button type="button" aria-pressed={changeAnswer === "keep"} onClick={() => setChangeAnswer("keep")}>Cất 5 xu vào túi</button>
          </div>
          <p className="kid-home-question-feedback" aria-live="polite">
            {changeAnswer === "return" && "Đúng rồi! Báo cô để hai bên kiểm lại tiền rồi trả phần nhận dư."}
            {changeAnswer === "keep" && "5 xu nhận dư vẫn là tiền của cô bán hàng. Em có thể báo cô để cùng kiểm lại."}
          </p>
        </div>
      </section>
    </div>
  );
}
