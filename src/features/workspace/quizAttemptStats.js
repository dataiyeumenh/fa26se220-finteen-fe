import { quizDeadline, quizDurationSeconds, remainingQuizSeconds, timestamp } from "./quizTiming.js";

const nonnegativeNumber = (value) => value != null && value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;

export function quizAttemptStats(quiz, result, now = Date.now()) {
  const attempt = { ...result, ...result?.attempt };
  const submitted = Boolean(attempt.attempted || attempt.state === "SUBMITTED" || attempt.submittedAt);
  const leaveCount = nonnegativeNumber(attempt.leaveCount);
  const hasAttemptDeadline = Number.isFinite(timestamp(attempt.deadlineAt)) ||
    (Number.isFinite(timestamp(attempt.startedAt)) && quiz?.mode === "TEST" && quizDurationSeconds(quiz) > 0);
  const deadline = hasAttemptDeadline ? quizDeadline(quiz, attempt) : null;
  const submittedAt = timestamp(attempt.submittedAt);
  // Completed attempts must never use today's clock in place of their submission time.
  const remainingSeconds = submitted
    ? (Number.isFinite(submittedAt) ? remainingQuizSeconds(deadline, submittedAt) : null) ?? nonnegativeNumber(attempt.remainingSeconds)
    : attempt.state === "IN_PROGRESS" ? remainingQuizSeconds(deadline, now) : null;
  return { leaveCount, remainingSeconds, submitted };
}

export function formatQuizTime(seconds) {
  if (seconds == null) return "Chưa có dữ liệu";
  const value = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const remainder = value % 60;
  const clock = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${clock}` : clock;
}
