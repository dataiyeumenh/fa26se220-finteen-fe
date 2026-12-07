import test from "node:test";
import assert from "node:assert/strict";
import { formatQuizTime, quizAttemptStats } from "../src/features/workspace/quizAttemptStats.js";

const startedAt = "2026-12-07T15:15:00+07:00";
const deadlineAt = "2026-12-07T15:45:00+07:00";
const quiz = { mode: "TEST", dueAt: "2026-12-07T15:30:00+07:00", durationSeconds: 1800 };

test("submitted time is frozen at submission and capped by the common deadline", () => {
  const row = { state: "SUBMITTED", leaveCount: 3, startedAt, deadlineAt, submittedAt: "2026-12-07T15:25:00+07:00" };
  assert.deepEqual(quizAttemptStats(quiz, row, Date.now()), { leaveCount: 3, remainingSeconds: 300, submitted: true });
});
test("live time counts down and never becomes negative", () => {
  const row = { state: "IN_PROGRESS", leaveCount: 0, deadlineAt };
  assert.equal(quizAttemptStats(quiz, row, Date.parse("2026-12-07T15:29:00+07:00")).remainingSeconds, 60);
  assert.equal(quizAttemptStats(quiz, row, Date.parse(deadlineAt)).remainingSeconds, 0);
});
test("missing telemetry stays unknown rather than becoming zero", () => {
  assert.deepEqual(quizAttemptStats(quiz, { attempted: true }), { leaveCount: null, remainingSeconds: null, submitted: true });
  assert.equal(quizAttemptStats(quiz, { state: "NOT_STARTED" }).remainingSeconds, null);
  assert.equal(formatQuizTime(null), "Chưa có dữ liệu");
  assert.equal(quizAttemptStats(quiz, { submittedAt: startedAt }).remainingSeconds, null);
});
test("nested attempt data and explicit remaining seconds are supported", () => {
  assert.deepEqual(quizAttemptStats(quiz, { attempted: true, attempt: { leaveCount: 0, remainingSeconds: 74 } }), { leaveCount: 0, remainingSeconds: 74, submitted: true });
  assert.equal(formatQuizTime(74), "01:14");
  assert.equal(formatQuizTime(3601), "01:00:01");
  assert.equal(quizAttemptStats({}, { submittedAt: startedAt, remainingSeconds: 74 }).remainingSeconds, 74);
});
test("late submissions show zero, while untimed practice has no countdown", () => {
  assert.equal(quizAttemptStats(quiz, { submittedAt: deadlineAt, deadlineAt }).remainingSeconds, 0);
  assert.equal(quizAttemptStats({ mode: "PRACTICE", dueAt: quiz.dueAt }, { submittedAt: startedAt }).remainingSeconds, null);
});
