import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { auth } from "/src/api/auth.api.js";
import TeacherQuizContent from "/src/pages/Teacher/Quiz/components/TeacherQuizContent.jsx";
import KidQuizTake from "/src/pages/Kid/Quiz/KidQuizTake.jsx";
import { teacherQuizApi } from "/src/pages/Teacher/Quiz/api/teacherQuizApi.js";
import { kidQuizApi } from "/src/pages/Kid/Quiz/api/kidQuizApi.js";

const root = createRoot(document.getElementById("root"));
const snapshot = { actor: { id: "timing-qa" }, loading: false, entitlements: [] };
auth.getSnapshot = () => snapshot;
auth.ensureLearnerDashboard = async () => ({});
const questions = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, externalId: `OECD-${i}`, stem: `Question ${i}`, options: ["A", "B"], correctIndex: 0 }));
teacherQuizApi.listQuestions = async () => questions;
teacherQuizApi.listMyQuestions = async () => [];
let created = 0, updated = 0;
teacherQuizApi.createQuiz = async () => { created++; };
teacherQuizApi.updateQuiz = async () => { updated++; };
const assert = (condition, message) => { if (!condition) throw Error(message); };
const wait = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms));
const until = async check => {
  for (let i = 0; i < 400; i++) { if (check()) return; await wait(); }
  throw Error("Timed out waiting for quiz timing UI");
};
const button = text => [...document.querySelectorAll("button")].find(el => el.textContent.trim() === text);
const fill = (selector, value) => {
  const node = document.querySelector(selector);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(node, value);
  node.dispatchEvent(new Event("input", { bubbles: true }));
};
const mount = async content => {
  root.render(null); await wait();
  root.render(<RouterProvider router={createMemoryRouter([{ path: "/quiz/:id", element: content }], { initialEntries: ["/quiz/test"] })} />);
};
const results = [];
try {
  const state = { groups: [{ id: "g", name: "Lớp QA" }], quizzes: [], groupId: "g", loading: false, setGroupId: () => {}, reload: () => {}, refresh: async () => {} };
  await mount(<TeacherQuizContent quizState={state} />);
  await until(() => button("Tạo đề")); button("Tạo đề").click();
  await until(() => document.querySelector('input[name="dueAt"]'));
  document.querySelectorAll('input[type="radio"]')[1].click();
  await until(() => document.querySelector('input[name="durationMinutes"]'));
  const due = new Date(Date.now() + 15 * 60_000);
  fill('input[name="dueAt"]', new Date(due.getTime() - due.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
  fill('input[name="durationMinutes"]', "30");
  await until(() => document.body.textContent.includes("ngắn hơn thời gian làm bài 30 phút"));
  assert(button("Tạo đề nháp").disabled, "Insufficient time must disable creation");
  fill('input[name="title"]', "Timing QA");
  await until(() => document.querySelector('.ws-question-sets input[type="checkbox"]'));
  document.querySelector('.ws-question-sets input[type="checkbox"]').click();
  await wait();
  document.querySelector("form.ws-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => document.querySelector(".ws-notice"));
  assert(created === 0, "Submitting the form bypassed timing validation");
  fill('input[name="durationMinutes"]', "");
  await until(() => document.body.textContent.includes("ngắn hơn thời gian làm bài 20 phút"));
  assert(button("Tạo đề nháp").disabled, "Auto-calculated duration did not block creation");
  fill('input[name="drawCount"]', "5");
  await until(() => !button("Tạo đề nháp").disabled);
  document.querySelectorAll('input[type="radio"]')[0].click();
  await until(() => !document.getElementById("quiz-timing-error"));
  assert(!button("Tạo đề nháp").disabled, "Practice was blocked by test timing");
  document.querySelectorAll('input[type="radio"]')[1].click();
  fill('input[name="durationMinutes"]', "5");
  await until(() => !document.body.textContent.includes("ngắn hơn thời gian làm bài"));
  button("Tạo đề nháp").click();
  await until(() => created === 1);
  results.push("Creation is disabled and form submission blocked for insufficient explicit/default duration; fixing duration allows saving; practice remains available");

  const draft = { id: "draft", groupId: "g", title: "Draft QA", mode: "TEST", dueAt: due.toISOString(), durationSeconds: 1800, questionIds: ["q0"], questionCount: 1 };
  teacherQuizApi.getQuiz = async () => ({ quiz: draft, questions: [questions[0]] });
  await mount(<TeacherQuizContent quizState={{ ...state, quizzes: [draft] }} />);
  await until(() => button("Sửa")); button("Sửa").click();
  await until(() => button("Lưu thay đổi"));
  assert(button("Lưu thay đổi").disabled, "Editing bypasses the timing restriction");
  document.querySelector("form.ws-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => document.querySelector(".ws-notice"));
  assert(updated === 0, "Invalid draft was updated");
  fill('input[name="durationMinutes"]', "5");
  await until(() => !button("Lưu thay đổi").disabled);
  button("Lưu thay đổi").click();
  await until(() => updated === 1);
  results.push("Draft editing blocks insufficient time and saves after correction");

  let starts = 0, submissions = 0, saves = 0;
  let expired = true;
  kidQuizApi.getLearnerQuiz = async () => ({ id: "test", mode: "TEST", title: "Timing QA", dueAt: new Date(Date.now() + (expired ? -1000 : 4000)).toISOString(), durationSeconds: 1800 });
  kidQuizApi.startAttempt = async () => {
    starts++;
    return { attemptId: "timing-qa", serverNow: new Date().toISOString(), startedAt: new Date().toISOString(), deadlineAt: new Date(Date.now() + 1800_000).toISOString(), questions: [{ id: "q", pos: 0, stem: "QA", options: ["A", "B"] }] };
  };
  kidQuizApi.saveAttemptAnswer = async () => { saves++; };
  kidQuizApi.submitAttempt = async () => {
    submissions++;
    if (submissions === 1) throw Error("Network unavailable");
    return { score: 1, totalQuestions: 1 };
  };
  await mount(<KidQuizTake />);
  await until(() => document.body.textContent.includes("Bài Quiz đã quá hạn nộp."));
  assert(starts === 0, "Expired quiz created an attempt");
  results.push("Direct access to expired quiz cannot start an attempt");
  expired = false;
  await mount(<KidQuizTake />);
  await until(() => document.querySelector('[role="timer"]'));
  const timer = document.querySelector('[role="timer"]').textContent;
  assert(!timer.includes("30:00") && /00:0[0-4]/.test(timer), "Timer ignored common deadline: " + timer);
  document.querySelector('input[type="radio"]').click();
  await until(() => saves === 1);
  await until(() => submissions === 1);
  assert([...document.querySelectorAll('input[type="radio"]')].every(el => el.disabled), "Answers remain editable after expiry");
  await until(() => submissions === 2);
  await until(() => document.body.textContent.includes("Kết quả bài làm"));
  await wait(1200);
  assert(submissions === 2, "Successful auto-submit repeated");
  results.push("Common deadline caps timer, locks answers, auto-submits, retries network failure and stops after success");
  document.body.insertAdjacentHTML("beforeend", '<pre id="production-result"></pre>');
  document.getElementById("production-result").textContent = JSON.stringify({ status: "PASS", results });
} catch (error) {
  document.body.insertAdjacentHTML("beforeend", '<pre id="production-result"></pre>');
  document.getElementById("production-result").textContent = JSON.stringify({ status: "FAIL", error: error.stack, results });
}
