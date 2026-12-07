import { CheckCircle2, Clock3, Send, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Modal } from "@/features/workspace/ui";
import { useKidQuiz } from "./hooks/useKidQuizzes";
import { ContentSkeleton } from "@/components/feedback/LoadingState";

import { quizDeadline, timestamp, remainingQuizSeconds } from "@/features/workspace/quizTiming.js";

const formatRemainingTime = (seconds) => {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
};

export default function KidQuizTake() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { quiz, answers, result, busy, error, choose, submit, attempt, leaveCount, answerSync } = useKidQuiz(id, location.state?.quiz);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const submitRef = useRef(submit);
  const autoSubmittedRef = useRef(false);
  const retryAfterRef = useRef(0);
  const effectiveDeadline = quizDeadline(quiz, attempt);
  const resultTotal = Number(result?.totalQuestions ?? result?.total ?? quiz?.questions?.length) || quiz?.questions?.length || 0;
  const resultAnswers = result?.review || result?.paper || result?.answers || result?.results || result?.questionResults || [];
  const reviewAnswers = quiz?.questions?.map((question, index) => {
    const position = question.pos ?? index;
    const submitted = Array.isArray(resultAnswers)
      ? resultAnswers.find((item) =>
          (item?.questionId != null && String(item.questionId) === String(question.id)) ||
          (item?.pos != null && Number(item.pos) === Number(position)) ||
          (item?.position != null && Number(item.position) === Number(position)))
      : null;
    const chosenIndex = submitted?.chosen ?? submitted?.chosenPos ?? submitted?.chosenIndex ?? answers[String(position)] ?? answers[question.id];
    const correctIndex = submitted?.correctPos ?? submitted?.correctIndex;
    const correct = typeof submitted?.correct === "boolean"
      ? submitted.correct
      : Number.isInteger(correctIndex) && Number.isInteger(chosenIndex)
        ? correctIndex === chosenIndex
        : null;
    return { ...question, ...submitted, position, chosenIndex, correctIndex, correct };
  }) || [];

  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    const deadlineMs = effectiveDeadline;
    if (quiz?.mode !== "TEST" || deadlineMs == null || result) {
      return undefined;
    }

    const serverNowMs = timestamp(attempt?.serverNow);
    const localDeadlineMs = Number.isFinite(serverNowMs)
      ? (attempt.receivedAt ?? Date.now()) + (deadlineMs - serverNowMs)
      : deadlineMs;

    const tick = () => {
      const nextSeconds = remainingQuizSeconds(localDeadlineMs, Date.now());
      setRemainingSeconds(nextSeconds);
      if (nextSeconds === 0 && !autoSubmittedRef.current && Date.now() >= retryAfterRef.current) {
        autoSubmittedRef.current = true;
        setConfirmSubmit(false);
        setAutoSubmitting(true);
        void Promise.resolve(submitRef.current({ allowUnsaved: true })).then((success) => {
          if (!success) {
            retryAfterRef.current = Date.now() + 5000;
            autoSubmittedRef.current = false;
          }
        }).finally(() => setAutoSubmitting(false));
      }
    };

    const initialTick = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    window.addEventListener("online", tick);
    window.addEventListener("focus", tick);
    return () => {
      window.removeEventListener("online", tick);
      window.removeEventListener("focus", tick);
      window.clearTimeout(initialTick);
      window.clearInterval(timer);
    };
  }, [attempt?.attemptId, attempt?.id, effectiveDeadline, attempt?.serverNow, attempt?.receivedAt, quiz?.mode, result]);

  const timeExpired = quiz?.mode === "TEST" && remainingSeconds === 0;
  if (error && !quiz)
    return (
      <>
        <h1>Không thể mở bài</h1>
        <p>{error}</p>
        <Link className="ws-btn" to="/dashboard/kid/quiz">
          Quay lại
        </Link>
      </>
    );
  if (!quiz) return <ContentSkeleton variant="cards" cards={2} label="Đang tải đề Quiz…" />;
  if (!quiz.questions?.length) return <div className="ws-quiz-page"><h1>Chưa mở được câu hỏi</h1><p className="ws-notice" role="alert">{error || "Hệ thống chưa trả về nội dung đề. Vui lòng quay lại danh sách và mở lại bài."}</p><Link className="ws-btn" to="/dashboard/kid/quiz">← Quay lại danh sách Quiz</Link></div>;
  return (
    <div className="ws-quiz-page">
      <header className="ws-quiz-page-header">
        <div>
          <Link to="/dashboard/kid/quiz">← Danh sách Quiz</Link>
          <h1>{quiz.title || "Bài Quiz"}</h1>
          <p>{quiz.questions.length} câu · {quiz.mode === "PRACTICE" ? "chế độ luyện tập" : quiz.mode === "TEST" ? "chế độ kiểm tra, làm một lần" : "chỉ được nộp một lần"}</p>
          {effectiveDeadline != null && <p className="ws-pill">Hạn phiên làm bài: {new Date(effectiveDeadline).toLocaleString("vi-VN")} · Rời trang {leaveCount} lần</p>}
          {quiz.mode === "TEST" && !result && <p>Bài tự nộp khi hết thời gian làm bài hoặc đến hạn nộp, tùy mốc nào đến trước.</p>}
        </div>
        {quiz.mode === "TEST" && remainingSeconds != null && (
          <div className={`ws-quiz-timer${remainingSeconds <= 60 ? " is-urgent" : ""}`} role="timer" aria-live={remainingSeconds <= 60 ? "polite" : "off"}>
            <Clock3 size={22} aria-hidden="true" />
            <span>
              <small>Thời gian còn lại</small>
              <strong>{formatRemainingTime(remainingSeconds)}</strong>
            </span>
          </div>
        )}
      </header>
      {autoSubmitting && <p className="ws-notice" role="status">Đã hết thời gian. Hệ thống đang tự động nộp bài của em…</p>}
      {attempt && !result && (
        <p
          className={`ws-quiz-save-status${answerSync.failed ? " is-offline" : answerSync.saving || answerSync.pendingCount ? " is-saving" : " is-saved"}`}
          role="status"
          aria-live="polite"
        >
          {answerSync.failed
            ? "Mất mạng — sẽ tự lưu khi có mạng"
            : answerSync.saving || answerSync.pendingCount
              ? "Đang lưu…"
              : "Đã lưu"}
        </p>
      )}
      {error && (
        <p className="ws-notice" role="alert">
          {error}
        </p>
      )}
      {!result && (
        <form
          className="ws-quiz-page-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) setConfirmSubmit(true);
          }}
        >
          <div className="ws-quiz-question-list">
            {quiz.questions.map((question, index) => {
              const position = question.pos ?? index;
              const answerKey = attempt ? String(position) : question.id;
              return (
              <fieldset className="ws-question ws-checks" key={question.id || position}>
                <legend>
                  {index + 1}. {question.stem}
                </legend>
                {(question.options || []).map((option, optionIndex) => (
                  <label key={`${position}-${optionIndex}`}>
                    <input
                      type="radio"
                      name={String(question.id || position)}
                      checked={answers[answerKey] === optionIndex}
                      disabled={busy || timeExpired}
                      onChange={() => choose(question.id, optionIndex, position)}
                    />
                    <b>{String.fromCharCode(65 + optionIndex)}</b>
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>);
            })}
          </div>
          <button className="ws-btn primary" disabled={busy || timeExpired}>
            {busy || autoSubmitting ? "Đang nộp…" : "Nộp bài"}
          </button>
        </form>
      )}
      {confirmSubmit && !result && (
        <Modal
          className="ws-quiz-submit-modal"
          title="Sẵn sàng nộp bài?"
          description={quiz.mode === "PRACTICE" ? "Hãy kiểm tra lại các câu trả lời trước khi xác nhận. Em vẫn có thể luyện tập lại trước hạn nộp." : "Bài kiểm tra chỉ được làm và nộp một lần. Hãy kiểm tra lại các câu trả lời trước khi xác nhận."}
          onClose={() => setConfirmSubmit(false)}
        >
          <div className="ws-quiz-submit-summary">
            <span className="ws-quiz-submit-icon" aria-hidden="true"><Send size={26} /></span>
            <div>
              <strong>{quiz.title || "Bài Quiz"}</strong>
              <p>Đã trả lời {Object.values(answers).filter((value) => value != null).length}/{quiz.questions.length} câu</p>
            </div>
          </div>
          {Object.values(answers).filter((value) => value != null).length < quiz.questions.length && (
            <p className="ws-quiz-submit-warning" role="status">
              Còn {quiz.questions.length - Object.values(answers).filter((value) => value != null).length} câu chưa trả lời. Bạn có thể quay lại để hoàn thành bài.
            </p>
          )}
          <div className="ws-quiz-submit-actions">
            <button
              type="button"
              className="ws-btn primary"
              disabled={busy}
              onClick={() => {
                setConfirmSubmit(false);
                void submit();
              }}
            >
              Xác nhận nộp bài
            </button>
            <button type="button" className="ws-btn" autoFocus onClick={() => setConfirmSubmit(false)}>
              Quay lại làm bài
            </button>
          </div>
        </Modal>
      )}
      {result && (quiz.kind === "POST_TEST" ? (
        <Modal
          className="ws-quiz-submitted-modal"
          title="Đã nộp bài"
          description="Bài hậu trắc của em đã được ghi nhận."
          onClose={() => navigate("/dashboard/kid/quiz")}
        >
          <div className="ws-quiz-submit-actions">
            <button type="button" className="ws-btn primary" onClick={() => navigate("/dashboard/kid/quiz")}>
              Đóng
            </button>
          </div>
        </Modal>
      ) : (
        <Modal
          className="ws-quiz-result-modal"
          title="Kết quả bài làm"
          onClose={() => navigate("/dashboard/kid/quiz")}
        >
          <div className="ws-quiz-result-summary">
            <CheckCircle2 aria-hidden="true" />
            <div>
              <small>ĐÃ HOÀN THÀNH</small>
              <h2>{result.score == null ? "Kết quả sẽ có sau hạn nộp" : resultTotal > 0 ? `${result.score}/${resultTotal} câu đúng` : `${result.score} câu đúng`}</h2>
            </div>
          </div>
          <div className="ws-quiz-result-review" aria-label="Chi tiết câu trả lời">
            {reviewAnswers.map((answer, index) => {
              const hasCorrectness = typeof answer.correct === "boolean";
              const chosenText = Number.isInteger(answer.chosenIndex) && answer.chosenIndex >= 0
                ? `${String.fromCharCode(65 + answer.chosenIndex)}. ${answer.options?.[answer.chosenIndex] ?? "Không có nội dung đáp án"}`
                : "Chưa trả lời";
              return (
                <article
                  className={`ws-quiz-answer ${!hasCorrectness ? "is-pending" : answer.correct ? "is-correct" : "is-wrong"}`}
                  key={answer.questionId || answer.id || answer.position}
                >
                  <strong>{index + 1}. {answer.stem}</strong>
                  <p className="ws-quiz-answer-status">
                    {!hasCorrectness ? <Clock3 size={18} aria-hidden="true" /> : answer.correct ? <CheckCircle2 size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />}
                    {!hasCorrectness ? "Đã ghi nhận câu trả lời" : answer.correct ? "Trả lời đúng" : "Trả lời sai"}
                  </p>
                  <div className="ws-quiz-answer-choice">
                    <span>Em đã chọn</span>
                    <strong>{chosenText}</strong>
                  </div>
                  {hasCorrectness && !answer.correct && Number.isInteger(answer.correctIndex) && answer.correctIndex >= 0 && answer.options?.[answer.correctIndex] != null && (
                    <div className="ws-quiz-answer-solution">
                      <span>Đáp án đúng</span>
                      <strong>{String.fromCharCode(65 + answer.correctIndex)}. {answer.options[answer.correctIndex]}</strong>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <button
            className="ws-btn primary"
            onClick={() => navigate("/dashboard/kid/quiz")}
          >
            Hoàn tất
          </button>
        </Modal>
      ))}
    </div>
  );
}
