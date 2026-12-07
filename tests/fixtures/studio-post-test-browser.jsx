import { createRoot } from "react-dom/client";
import { auth } from "/src/api/auth.api.js";
import QuestionsPage from "/src/features/studio/QuestionsPage.jsx";
import "/src/index.css";

let root = createRoot(document.getElementById("root"));
const assert = (value, message) => { if (!value) throw new Error(message); };
const until = async (check) => {
  for (let i = 0; i < 200; i++) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 30)); }
  throw new Error("Timed out waiting for Studio");
};
const button = (text) => [...document.querySelectorAll("button")].find(node => node.textContent.trim() === text);
const requests = [];
let actor = { id: "editor", roles: ["GAME_EDITOR"] };
let failSave = false;
const questions = [
  { id: "common", stem: "Câu dùng chung", options: ["A", "B"], correctIndex: 0, pool: "CEE", chapter: null },
  { id: "post-1", stem: "Câu hậu trắc chương một", options: ["A", "B"], correctIndex: 1, pool: "FINTEEN_POST", chapter: 1 },
];
const chapterTitles = ["Tiền đầu tiên", "Tháng đầu tiên và mục tiêu lớn", "Công việc đầu tiên", "Mua thông minh", "Ngân hàng và lãi", "Mượn tiền có dễ không?", "Biến cố bất ngờ", "Tiền sinh tiền và kế hoạch 18 tuổi"];
window.studioPostTestReview = async () => {
  root.unmount(); actor = { id: "editor", roles: ["GAME_EDITOR"] };
  root = createRoot(document.getElementById("root"));
  root.render(<QuestionsPage notify={() => {}} />);
  await until(() => button("Quiz sau bài kiểm tra")); button("Quiz sau bài kiểm tra").click();
  await until(() => document.querySelectorAll(".sp-post-test-chapter").length === 8);
};
auth.getSnapshot = () => ({ actor, loading: false });
auth.accountRequest = async (path, options = {}) => {
  requests.push({ path, ...options });
  if (path === "/api/studio/chapters") return chapterTitles.map((title, index) => ({ code: `CH0${index + 1}`, chapterNumber: index + 1, title }));
  const url = new URL(path, "http://fixture");
  if (url.pathname === "/api/studio/questions" && options.method === "POST") {
    if (failSave) throw new Error("Không lưu được câu hỏi");
    const item = { id: `created-${questions.length}`, ...options.body };
    questions.push(item); return item;
  }
  if (url.pathname === "/api/studio/questions") return questions.filter(q => (!url.searchParams.get("chapter") || q.chapter === Number(url.searchParams.get("chapter"))) && (url.searchParams.get("includeRetired") || !q.retiredAt));
  if (path.endsWith("/retire")) { questions.find(q => path.includes(q.id)).retiredAt = "2026-12-07"; return {}; }
  if (path.endsWith("/restore")) { questions.find(q => path.includes(q.id)).retiredAt = null; return {}; }
  if (options.method === "PUT") { const item = questions.find(q => path.endsWith(q.id)); Object.assign(item, options.body); return item; }
  throw new Error(`Unexpected request: ${path}`);
};
const fill = (node, value) => {
  const setter = Object.getOwnPropertyDescriptor(node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value").set;
  setter.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true }));
};
const results = [];
try {
  root.render(<QuestionsPage notify={() => {}} />);
  await until(() => document.querySelectorAll(".sp-question-card").length === 2);
  button("Quiz sau bài kiểm tra").click();
  await until(() => document.querySelectorAll(".sp-post-test-chapter").length === 8);
  const cards = [...document.querySelectorAll(".sp-post-test-chapter")];
  const heights = cards.map(card => card.getBoundingClientRect().height);
  assert(Math.max(...heights) - Math.min(...heights) < 1, "Chapter card heights are inconsistent");
  for (const card of cards) {
    const bounds = card.getBoundingClientRect(), action = card.querySelector("button").getBoundingClientRect();
    assert(Math.abs(bounds.bottom - action.bottom - 21) < 1, "Chapter action is not aligned with the card footer");
    assert(action.left >= bounds.left && action.right <= bounds.right, "Chapter action overflows its card");
  }
  assert(!document.querySelector(".sp-question-list"), "Chapter overview must not mix questions from different chapters");
  assert(document.querySelector(".sp-post-test-chapter").textContent.includes("1 câu đang dùng"), "Chapter count is incorrect");
  document.querySelector('[aria-label="Chỉnh sửa hậu trắc chương 2"]').click();
  await until(() => document.body.textContent.includes("Chưa có câu hỏi"));
  assert(document.querySelector("h1").textContent.includes("chương 2"), "Selected chapter is missing from the heading");
  button("Thêm câu hỏi hậu trắc").click();
  await until(() => document.querySelector('[role="dialog"]'));
  const dialog = document.querySelector('[role="dialog"]');
  assert(dialog.querySelector('[name="chapter"]').value === "2", "New question lost the selected chapter");
  assert(dialog.querySelector('[name="chapter"]').readOnly, "Post-test form can accidentally move a question to another chapter");
  assert(dialog.querySelector('[name="pool"]').value === "FINTEEN_POST", "New post-test question uses the wrong pool");
  fill(dialog.querySelector("textarea"), "Câu mới chương hai");
  [...dialog.querySelectorAll('[aria-label^="Nội dung lựa chọn"]')].forEach((node, index) => fill(node, `Đáp án ${index}`));
  await new Promise(resolve => setTimeout(resolve, 30));
  failSave = true;
  dialog.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => document.querySelector('[role="alert"]'));
  assert(document.querySelector('[role="dialog"]'), "Failed save closed the form");
  failSave = false;
  dialog.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => !document.querySelector('[role="dialog"]') && document.querySelector(".sp-question-list")?.textContent.includes("Câu mới chương hai"));
  const created = questions.at(-1);
  assert(created.chapter === 2 && created.pool === "FINTEEN_POST", "Create request did not persist chapter and pool");
  button("Chỉnh sửa").click(); await until(() => document.querySelector('[role="dialog"]'));
  fill(document.querySelector('[role="dialog"] textarea'), "Câu đã sửa chương hai");
  await new Promise(resolve => setTimeout(resolve, 30));
  document.querySelector('[role="dialog"] form').dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => !document.querySelector('[role="dialog"]') && created.stem === "Câu đã sửa chương hai");
  button("Tạo câu thay thế").click(); await until(() => document.querySelector('[role="dialog"]'));
  assert(document.querySelector('[name="replacesId"]').value === created.id, "Replacement is not linked to the original question");
  button("Huỷ").click(); await until(() => !document.querySelector('[role="dialog"]'));
  button("← Danh sách chương").click();
  await until(() => document.querySelectorAll(".sp-post-test-chapter").length === 8);
  assert([...document.querySelectorAll(".sp-post-test-chapter")][1].textContent.includes("1 câu đang dùng"), "Chapter count did not refresh after creating a question");
  document.querySelector('[aria-label="Chỉnh sửa hậu trắc chương 1"]').click();
  await until(() => document.querySelector(".sp-question-list")?.textContent.includes("Câu hậu trắc chương một"));
  assert(!document.querySelector(".sp-question-list").textContent.includes("Câu đã sửa chương hai"), "Chapter editor leaked questions from another chapter");
  button("Ngừng dùng").click(); await until(() => document.querySelector('[role="dialog"]'));
  [...document.querySelectorAll('[role="dialog"] button')].find(node => node.textContent.trim() === "Ngừng dùng").click();
  await until(() => !document.querySelector('[role="dialog"]') && !document.querySelector(".sp-question-list"));
  const retiredFilter = document.querySelector('[name="includeRetired"]'); retiredFilter.click();
  document.querySelector('form[role="search"]').dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await until(() => button("Khôi phục")); button("Khôi phục").click();
  await until(() => button("Ngừng dùng") && !button("Khôi phục"));
  results.push("Retire and restore stay within the selected chapter");
  button("Kho câu hỏi").click();
  await until(() => document.querySelector(".sp-question-list")?.textContent.includes("Câu dùng chung"));
  results.push("Tab isolation, chapter selection, create defaults, failed save, create/edit persistence and replacement identity");
  root.unmount();
  actor = { id: "reviewer", roles: ["GAME_REVIEWER"] };
  root = createRoot(document.getElementById("root"));
  root.render(<QuestionsPage notify={() => {}} />);
  await until(() => button("Quiz sau bài kiểm tra")); button("Quiz sau bài kiểm tra").click();
  await until(() => document.querySelector('[aria-label="Xem hậu trắc chương 1"]'));
  document.querySelector('[aria-label="Xem hậu trắc chương 1"]').click();
  await until(() => document.querySelectorAll(".sp-question-card").length === 1);
  assert(!button("Thêm câu hỏi hậu trắc") && !button("Chỉnh sửa"), "Read-only reviewer can edit post-test questions");
  assert(!requests.some(request => request.path.startsWith("/api/quizzes")), "Studio used teacher quiz APIs");
  results.push("Read-only permissions and existing Studio API usage");
  const output = document.createElement("pre"); output.id = "production-result"; output.textContent = JSON.stringify({ status: "PASS", results }); document.body.append(output);
} catch (error) {
  const output = document.createElement("pre"); output.id = "production-result"; output.textContent = JSON.stringify({ status: "FAIL", error: error.stack }); document.body.append(output);
}
