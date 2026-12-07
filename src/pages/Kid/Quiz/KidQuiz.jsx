import { CheckCircle2, ClipboardList, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { isQuizOverdue, quizDurationSeconds, remainingQuizSeconds, timestamp } from "@/features/workspace/quizTiming.js";
import { Link } from "react-router-dom";
import { Empty, Heading } from "@/features/workspace/ui";
import { useWorkspace } from "@/features/workspace/useWorkspace";
import { dateLabel } from "@/features/workspace/format";
import { useKidQuizzes } from "./hooks/useKidQuizzes";
import { ContentSkeleton } from "@/components/feedback/LoadingState";

const quizTotal = (quiz) => Number(quiz?.totalQuestions ?? quiz?.total ?? quiz?.questionCount) || 0;
const scoreOnTen = (value, total) => total > 0 ? `${value}/${total} câu đúng` : `${value} câu đúng`;
const scoreLabel = (quiz) => {
  if (quiz?.score == null) return "Chờ công bố";
  const total = quizTotal(quiz);
  return scoreOnTen(quiz.score, total);
};
const canRetryPractice = (quiz) => quiz?.mode === "PRACTICE" && !quiz?.overdue && (!quiz?.dueAt || Number.isNaN(new Date(quiz.dueAt).getTime()) || new Date(quiz.dueAt).getTime() > Date.now());
const questionCountLabel = (quiz) => {
  const count = Number(quiz?.questionCount ?? quiz?.drawCount ?? quiz?.totalQuestions ?? quiz?.total);
  return Number.isFinite(count) && count > 0 ? `${count} câu hỏi` : "Số câu sẽ hiển thị khi mở bài";
};
export default function KidQuiz() {
  const { actor } = useWorkspace();
  const { pending, pendingPostTests, completed, loading, error, refresh } = useKidQuizzes();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const familyChild = actor?.learnerRole === "child" || actor?.plan === "parent";
  return (
    <div className="ws-kid-quiz">
      <Heading
        title={familyChild ? "Bài trắc nghiệm sau chương" : "Quiz của bạn"}
        description={familyChild
          ? "Hoàn thành bài trắc nghiệm sau mỗi chương để ghi nhận kết quả vào báo cáo học tập của em."
          : "Hoàn thành bài luyện tập, bài kiểm tra của lớp và bài trắc nghiệm sau chương được giao."}
      >
        <button className="ws-btn" onClick={() => void refresh()}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </Heading>
      {error && (
        <p className="ws-notice" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <ContentSkeleton variant="cards" cards={3} label="Đang tải danh sách Quiz…" />
      ) : (
        <>
          <section className="ws-kid-quiz-overview">
            <article>
              <ClipboardList />
              <strong>{familyChild ? pendingPostTests.length : pending.length}</strong>
              <p>{familyChild ? "Bài sau chương chờ làm" : "Bài chờ làm"}</p>
            </article>
            <article>
              <CheckCircle2 />
              <strong>{completed.length}</strong>
              <p>Đã hoàn thành</p>
            </article>
          </section>
          <section className="ws-kid-quiz-section">
            <h2>{familyChild ? "Bài trắc nghiệm sau chương chờ làm" : "Chờ làm bài"}</h2>
            {pending.length ? (
              <div className="ws-kid-quiz-grid">
                {pending.map((quiz) => (
                  <article className="ws-kid-quiz-card pending" key={quiz.id}>
                    <span className="ws-pill">
                      {quiz.kind === "POST_TEST"
                        ? `Bài trắc nghiệm sau chương ${quiz.chapter}`
                        : "Đề giáo viên"}
                    </span>
                    <h3>{quiz.title || "Bài Quiz"}</h3>
                    <p>{questionCountLabel(quiz)}</p>
                    <p className="ws-kid-quiz-card-due">{quiz.dueAt ? `Hạn nộp: ${new Date(quiz.dueAt).toLocaleString("vi-VN")}` : null}</p>
                    <p className="ws-kid-quiz-card-duration">{quiz.mode === "TEST" ? <>Thời lượng tối đa: {quizDurationSeconds(quiz) ? quizDurationSeconds(quiz) / 60 + " phút" : "Theo đề kiểm tra"}. Bài tự nộp khi hết giờ hoặc đến hạn nộp.</> : null}</p>
                    <p className="ws-kid-quiz-card-available" role={quiz.mode === "TEST" ? "status" : undefined}>{quiz.mode === "TEST" && !isQuizOverdue(quiz, now) && Number.isFinite(timestamp(quiz.dueAt)) ? <>Nếu bắt đầu bây giờ, em có tối đa {Math.ceil(Math.min(quizDurationSeconds(quiz) ?? Infinity, remainingQuizSeconds(timestamp(quiz.dueAt), now)) / 60)} phút; thời gian còn lại được tính bằng đồng hồ trong bài.</> : null}</p>
                    {isQuizOverdue(quiz, now) ? (
                      <button className="ws-btn" disabled>
                        Đã quá hạn
                      </button>
                    ) : (
                      <Link
                        className="ws-btn primary"
                        to={`/dashboard/kid/quiz/${quiz.id}`}
                        state={{ quiz }}
                      >
                        Bắt đầu làm bài
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <Empty>{familyChild ? "Hiện chưa có bài trắc nghiệm sau chương cần hoàn thành." : "Không còn bài đang chờ."}</Empty>
            )}
          </section>
          <section className="ws-kid-quiz-section">
            <h2>Đã hoàn thành</h2>
            {completed.length ? (
              <div className="ws-kid-quiz-completed">
                {completed.map((quiz) => (
                  <article key={quiz.id}>
                    <strong className="ws-kid-completed-score">
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <span>{quiz.mode === "PRACTICE" ? `Lần đầu: ${scoreLabel(quiz)}` : scoreLabel(quiz)}</span>
                    </strong>
                    <div className="ws-kid-completed-copy">
                      <h3>{quiz.title || "Bài Quiz"}</h3>
                      <p>{quiz.submittedAt ? `Nộp ${dateLabel(quiz.submittedAt)}` : "Đã nộp bài"}</p>
                      {quiz.mode === "PRACTICE" && quiz.bestScore != null && <p>Điểm cao nhất: {scoreOnTen(quiz.bestScore, quizTotal(quiz))}</p>}
                    </div>
                    {quiz.mode === "PRACTICE" && <div className="ws-kid-completed-actions">
                      {canRetryPractice(quiz) && !isQuizOverdue(quiz, now)
                        ? <Link className="ws-btn primary" to={`/dashboard/kid/quiz/${quiz.id}`} state={{ quiz }} >Làm lại</Link>
                        : <span className="ws-pill">Đã hết hạn luyện tập</span>}
                    </div>}
                  </article>
                ))}
              </div>
            ) : (
              <Empty>{familyChild ? "Em chưa hoàn thành bài trắc nghiệm sau chương nào." : "Chưa có bài đã hoàn thành."}</Empty>
            )}
          </section>
        </>
      )}
    </div>
  );
}
