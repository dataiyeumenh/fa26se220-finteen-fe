import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { auth } from "/src/api/auth.api.js";
import MyQuestionBank from "/src/pages/Teacher/Quiz/components/MyQuestionBank.jsx";
import TeacherQuizContent from "/src/pages/Teacher/Quiz/components/TeacherQuizContent.jsx";
import KidQuizTake from "/src/pages/Kid/Quiz/KidQuizTake.jsx";
import { teacherQuizApi } from "/src/pages/Teacher/Quiz/api/teacherQuizApi.js";
import { kidQuizApi } from "/src/pages/Kid/Quiz/api/kidQuizApi.js";
import "/src/index.css";
import "/src/features/workspace/workspace.css";
import "/src/features/workspace/quiz.css";

const root = createRoot(document.getElementById("root"));
const snapshot = { actor: { id: "qa", role: "teacher", roles: ["GAME_EDITOR"] }, loading: false, entitlements: [] };
auth.getSnapshot = () => snapshot;
const questions = [
  { id: "q1", stem: "Hãy chọn cách tiết kiệm phù hợp.", options: ["Để dành", "Tiêu hết"], correctIndex: 0, externalId: "OECD_INFE-001", reference: { title: "OECD/INFE" } },
  { id: "q2", stem: "Nếu bạn thấy lo lắng về nợ, có thể bạn đang mắc nợ quá nhiều.", options: ["Hãy", "Không"], correctIndex: 0, externalId: "CFPB-001", reference: { title: "CFPB" } },
  { id: "q3", stem: "HÃY kiểm tra số tiền trước khi thanh toán.", options: ["Có", "Không"], correctIndex: 0, externalId: "FDIC_MONEY_SMART-001", reference: { title: "FDIC" } },
];
teacherQuizApi.listQuestions = async () => questions;
kidQuizApi.getLearnerQuiz = async () => ({ id: "quiz", title: "Bài kiểm tra", questions: [questions[0]] });
let submitted = 0, published = 0;
kidQuizApi.submitLearnerQuiz = async () => { submitted++; return { total: 1, correct: 1 }; };
const button = text => [...document.querySelectorAll("button")].find(el => el.textContent.trim() === text);
const until = async check => { for (let i = 0; i < 200; i++) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 30)); } throw Error("Timed out waiting for quiz UI"); };
const assert = (value, message) => { if (!value) throw Error(message); };
const fill = (node, value) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); };
const mount = async (content, path = "/quiz") => {
  root.render(null); await new Promise(resolve => setTimeout(resolve, 30));
  root.render(<div className="ws" style={{ maxWidth: 1160, margin: "20px auto", padding: 16 }}><RouterProvider router={createMemoryRouter([{ path: "/quiz/:id", element: content }, { path: "*", element: content }], { initialEntries: [path] })} /></div>);
};
const teacherState = { groups: [{ id: "group", name: "Lớp QA" }], groupId: "group", currentGroup: { id: "group" }, setGroupId: () => {}, quizzes: [{ id: "draft", title: "Đề nháp", questionCount: 1 }], loading: false, reload: () => {}, refresh: async () => {}, publishQuiz: async () => { published++; return true; }, deleteQuiz: async () => true };
window.quizReview = {
  bank: async () => { await mount(<MyQuestionBank shared />); await until(() => document.querySelectorAll(".ws-bank-list article").length === 3); },
  teacher: async () => { await mount(<TeacherQuizContent quizState={teacherState} />); await until(() => button("Phát hành")); button("Phát hành").click(); await until(() => document.querySelector('[role="dialog"]')); },
  student: async () => { await mount(<KidQuizTake />, "/quiz/quiz"); await until(() => button("Nộp bài")); button("Nộp bài").click(); await until(() => document.querySelector(".ws-quiz-submit-actions")); },
};
const results = [];
try {
  await window.quizReview.bank();
  const search = document.querySelector('input[type="search"]'); fill(search, "Hãy");
  await until(() => document.querySelectorAll(".ws-bank-list article").length === 2);
  assert(!document.querySelector(".ws-bank-list").textContent.includes("Nếu bạn thấy"), "Search matched an answer or removed Vietnamese accents");
  const source = document.querySelector(".ws-bank-filters select"); source.value = "OECD"; source.dispatchEvent(new Event("change", { bubbles: true }));
  await until(() => document.querySelectorAll(".ws-bank-list article").length === 1);
  fill(search, "không có kết quả"); await until(() => !document.querySelector(".ws-bank-list"));
  button("Xóa bộ lọc").click(); await until(() => document.querySelectorAll(".ws-bank-list article").length === 3);
  results.push("Question-only search, Vietnamese accents/case, source filter, empty results and reset");
  await window.quizReview.teacher();
  assert(button("Hủy"), "Publish dialog has no cancel button"); button("Hủy").click(); await until(() => !document.querySelector('[role="dialog"]'));
  assert(published === 0, "Cancel published the quiz");
  await window.quizReview.teacher(); button("Xác nhận").click(); await until(() => !document.querySelector('[role="dialog"]'));
  assert(published === 1, "Publish confirmation did not run exactly once");
  results.push("Teacher publish dialog cancellation and confirmation");
  await window.quizReview.student();
  const actions = [...document.querySelectorAll(".ws-quiz-submit-actions button")];
  assert(actions[0].textContent.trim() === "Xác nhận nộp bài" && actions[1].textContent.trim() === "Quay lại làm bài", "Student actions are in the wrong order");
  assert(!actions[0].querySelector("svg"), "Submit button still contains an icon");
  actions[1].click(); await until(() => !document.querySelector('[role="dialog"]')); assert(submitted === 0, "Cancel submitted the quiz");
  await window.quizReview.student();
  results.push("Student submit-left/cancel-right, no submit icon and cancellation");
  const output = document.createElement("pre"); output.id = "production-result"; output.textContent = JSON.stringify({ status: "PASS", results }); output.hidden = true; document.body.append(output);
} catch (error) {
  const output = document.createElement("pre"); output.id = "production-result"; output.textContent = JSON.stringify({ status: "FAIL", error: error.stack }); document.body.append(output);
}
