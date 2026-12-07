import test from "node:test";
import assert from "node:assert/strict";
import { hasInsufficientQuizTime, isQuizOverdue, quizDeadline, quizDurationSeconds, remainingQuizSeconds } from "../src/features/workspace/quizTiming.js";

const start = Date.parse("2026-12-07T15:15:00+07:00");
const dueAt = "2026-12-07T15:30:00+07:00";
const startedAt = new Date(start).toISOString();

test("test creation requires enough time for the full configured duration", () => {
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, durationMinutes: 30 }, start), true);
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, durationMinutes: 15 }, start), false);
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, durationMinutes: 15 }, start + 1), true);
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, durationMinutes: 5 }, Date.parse(dueAt)), true);
});

test("default duration and assigned question count also restrict creation", () => {
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, questionCount: 20 }, start), true);
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt, questionCount: 20, drawCount: 10 }, start), false);
  assert.equal(hasInsufficientQuizTime({ mode: "PRACTICE", dueAt, questionCount: 20 }, start), false);
  assert.equal(hasInsufficientQuizTime({ mode: "TEST", dueAt: "invalid", durationMinutes: 30 }, start), false);
});

test("30-minute test closes at the common deadline after 15 minutes", () => {
  const deadline = quizDeadline({ dueAt, durationMinutes: 30 }, { startedAt, deadlineAt: "2026-12-07T15:45:00+07:00" });
  assert.equal(remainingQuizSeconds(deadline, start), 900);
  assert.equal(remainingQuizSeconds(deadline, start + 10 * 60_000), 300);
  assert.equal(remainingQuizSeconds(deadline, start + 15 * 60_000), 0);
});

test("duration can expire before the common deadline", () => {
  assert.equal(quizDeadline({ dueAt, durationSeconds: 300 }, { startedAt }), start + 300_000);
});

test("an earlier server deadline is respected", () => {
  assert.equal(quizDeadline({ dueAt, durationMinutes: 30 }, { startedAt, deadlineAt: new Date(start + 60_000).toISOString() }), start + 60_000);
});

test("reloading keeps the original start time", () => {
  const quiz = { dueAt, durationMinutes: 10 };
  const deadline = quizDeadline(quiz, { startedAt });
  assert.equal(remainingQuizSeconds(deadline, start + 9 * 60_000), 60);
});

test("starting at or beyond the deadline is disallowed", () => {
  assert.equal(isQuizOverdue({ dueAt }, start), false);
  assert.equal(isQuizOverdue({ dueAt }, Date.parse(dueAt)), true);
  assert.equal(isQuizOverdue({ overdue: true }, start), true);
});

test("missing or invalid dates do not create an expired timer", () => {
  assert.equal(quizDeadline({}, null), null);
  assert.equal(quizDeadline({ dueAt: "invalid" }, { deadlineAt: "invalid" }), null);
  assert.equal(isQuizOverdue({}, start), false);
  assert.equal(remainingQuizSeconds(null, start), null);
});

test("default duration follows assigned questions and explicit duration wins", () => {
  assert.equal(quizDurationSeconds({ drawCount: 10, questionCount: 50 }), 600);
  assert.equal(quizDurationSeconds({ questionCount: 20 }), 1200);
  assert.equal(quizDurationSeconds({ durationMinutes: 30, drawCount: 10 }), 1800);
  assert.equal(quizDurationSeconds({}), null);
});
