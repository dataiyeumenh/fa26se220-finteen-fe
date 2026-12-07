import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { auth } from "/src/api/auth.api.js";
import KidQuiz from "/src/pages/Kid/Quiz/KidQuiz.jsx";
import { QuizResults } from "/src/pages/Teacher/Quiz/components/TeacherQuizContent.jsx";
import { teacherQuizApi } from "/src/pages/Teacher/Quiz/api/teacherQuizApi.js";
import { kidQuizApi } from "/src/pages/Kid/Quiz/api/kidQuizApi.js";
import "/src/index.css";
import "/src/features/workspace/workspace.css";
import "/src/features/workspace/quiz.css";

const root = createRoot(document.getElementById("root"));
const snapshot = { actor: { id: "qa", role: "teacher" }, loading: false, entitlements: [] };
auth.getSnapshot = () => snapshot;
const assert = (value, message) => { if (!value) throw Error(message); };
const wait = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms));
const until = async check => {
  for (let i = 0; i < 300; i++) { if (check()) return; await wait(); }
  throw Error("Timed out waiting for quiz results UI");
};
const quiz = { id: "qa", title: "Quiz QA", mode: "TEST", durationSeconds: 1200, dueAt: new Date(Date.now() + 3600_000).toISOString() };
kidQuizApi.listLearnerQuizzes = async () => ({ pending: [{ ...quiz, questionCount: 10 }, { id: "practice", title: "Practice QA", mode: "PRACTICE", questionCount: 16 }], completed: [] });
const submittedAt = new Date(Date.now() - 60_000).toISOString();
const deadlineAt = new Date(Date.parse(submittedAt) + 300_000).toISOString();
teacherQuizApi.getQuiz = async () => ({ quiz, questions: [] });
teacherQuizApi.getQuizResults = async () => ({ rows: [
  { slotId: "submitted", displayName: "Submitted QA", state: "SUBMITTED", score: 8, totalQuestions: 10, submittedAt },
  { slotId: "live", displayName: "Live QA", state: "IN_PROGRESS", leaveCount: 0, deadlineAt: new Date(Date.now() + 90_000).toISOString() },
  { slotId: "unknown", displayName: "Unknown QA", state: "SUBMITTED", score: 2, totalQuestions: 10 },
] });
let detailCalls = 0;
teacherQuizApi.getQuizSlotResult = async (_quizId, slotId) => {
  detailCalls++;
  return slotId === "submitted" ? { attempt: { leaveCount: 3, deadlineAt, submittedAt }, paper: [] } : { paper: [] };
};
async function mount(content) {
  root.render(null); await wait();
  root.render(<div className="ws" style={{ maxWidth: 1200, margin: "20px auto", padding: 12 }}><MemoryRouter>{content}</MemoryRouter></div>);
}
const results = [];
try {
  await mount(<KidQuiz />);
  await until(() => document.querySelectorAll(".ws-kid-quiz-card").length === 2);
  const cards = [...document.querySelectorAll(".ws-kid-quiz-card")];
  const rects = cards.map(el => el.getBoundingClientRect());
  assert(cards[1].querySelector(".ws-kid-quiz-card-duration").textContent === "", "Missing field is not blank");
  assert(cards[1].querySelector(".ws-kid-quiz-card-due").getBoundingClientRect().height > 0, "Missing deadline has no reserved space");
  if (Math.abs(rects[0].top - rects[1].top) < 1) {
    assert(Math.abs(rects[0].height - rects[1].height) < 1, "Cards have different heights");
    for (const selector of ["h3", ".ws-kid-quiz-card-due", ".ws-kid-quiz-card-duration", ".ws-kid-quiz-card-available", ".ws-btn"]) {
      assert(Math.abs(cards[0].querySelector(selector).getBoundingClientRect().top - cards[1].querySelector(selector).getBoundingClientRect().top) < 1, `Card rows do not align: ${selector}`);
    }
  }
  assert(document.documentElement.scrollWidth <= window.innerWidth, "Quiz cards overflow the viewport");
  results.push("Quiz cards reserve blank fields and align rows, height and buttons");
  await mount(<QuizResults quiz={quiz} onClose={() => {}} />);
  await until(() => document.querySelectorAll("tbody tr").length === 3);
  const rows = [...document.querySelectorAll("tbody tr")];
  assert(rows[0].textContent.includes("3 lần") && rows[0].textContent.includes("05:00"), "Submitted telemetry is missing");
  assert(rows[1].textContent.includes("0 lần"), "Zero leave count was treated as missing");
  assert(rows[2].textContent.includes("Chưa có dữ liệu"), "Missing telemetry was fabricated");
  assert(detailCalls >= 2, "List did not load missing telemetry from paper endpoint");
  const before = rows[1].querySelector(".ws-quiz-attempt-time strong").textContent;
  await wait(1200);
  assert(rows[1].querySelector(".ws-quiz-attempt-time strong").textContent !== before, "Live timer did not count down");
  assert(rows[0].textContent.includes("05:00"), "Submitted time continued counting down");
  rows[0].querySelector("button").click();
  await until(() => document.querySelector(".ws-quiz-attempt-stats"));
  const stats = document.querySelector(".ws-quiz-attempt-stats").textContent;
  assert(stats.includes("3 lần") && stats.includes("05:00") && stats.includes("lúc nộp bài"), "Paper detail lacks attempt stats");
  results.push("Teacher table and paper show leave count and frozen submission time; live timer counts down; unknown data stays unknown");
  document.body.insertAdjacentHTML("beforeend", '<pre id="production-result"></pre>');
  document.getElementById("production-result").textContent = JSON.stringify({ status: "PASS", results });
} catch (error) {
  document.body.insertAdjacentHTML("beforeend", '<pre id="production-result"></pre>');
  document.getElementById("production-result").textContent = JSON.stringify({ status: "FAIL", error: error.stack, results });
}
