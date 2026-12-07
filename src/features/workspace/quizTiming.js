export const timestamp = (value) => value ? new Date(value).getTime() : NaN;

export const isQuizOverdue = (quiz, now = Date.now()) =>
  Boolean(quiz?.overdue) || timestamp(quiz?.dueAt) <= now;

export function quizDurationSeconds(quiz) {
  const seconds = Number(quiz?.durationSeconds);
  if (seconds > 0) return seconds;
  const minutes = Number(quiz?.durationMinutes);
  if (minutes > 0) return minutes * 60;
  const count = Number(quiz?.drawCount || quiz?.questionCount || quiz?.questions?.length);
  return count > 0 ? count * 60 : null;
}

export function hasInsufficientQuizTime(quiz, now = Date.now()) {
  const duration = quizDurationSeconds(quiz);
  const due = timestamp(quiz?.dueAt);
  return quiz?.mode === "TEST" && duration > 0 && Number.isFinite(due) && due - now < duration * 1000;
}

// Server timestamps stay absolute; only the countdown is adjusted for clock skew.
export function quizDeadline(quiz, attempt) {
  const candidates = [timestamp(quiz?.dueAt), timestamp(attempt?.deadlineAt)];
  const startedAt = timestamp(attempt?.startedAt);
  const duration = quizDurationSeconds(quiz);
  if (Number.isFinite(startedAt) && duration) candidates.push(startedAt + duration * 1000);
  const valid = candidates.filter(Number.isFinite);
  return valid.length ? Math.min(...valid) : null;
}

export function remainingQuizSeconds(deadline, now) {
  return deadline == null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
}
