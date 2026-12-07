import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { auth } from "/src/api/auth.api.js";
import EditorPage from "/src/features/studio/EditorPage.jsx";
import "/src/index.css";
const snapshot = { actor: { id: "voice-editor", roles: ["GAME_EDITOR"] }, loading: false };
auth.getSnapshot = () => snapshot;
let saved = { id: "CH01", title: "Giọng nhân vật", initialStats: {}, sprites: {}, scenes: [
  { id: "S1", type: "dialogue", title: "Chào hỏi", speaker: "An", speakerId: "AN", text: "Xin chào", voiceUrl: "/assets/v/male.mp3", characters: [], nextSceneId: "END", variants: { "gender:FEMALE": { voice: "ngoc-huyen" } } },
  { id: "END", type: "ending", title: "Kết thúc" },
] };
auth.accountRequest = async (path, options = {}) => {
  if (path.endsWith("/draft")) {
    if (options.method === "PUT") { saved = structuredClone(options.body); return { warnings: [] }; }
    return { draft: { status: "DRAFT", revision: 1 }, content: structuredClone(saved) };
  }
  if (path.endsWith("/voice")) return { items: [
    { sceneId: "S1", speakerId: "AN", readText: "Xin chào", profile: "adam", status: "READY", voiceUrl: "/assets/v/male.mp3" },
    { sceneId: "S1", speakerId: "AN", readText: "Xin chào", profile: "ngoc-huyen", status: "READY", voiceUrl: "/assets/v/female.mp3" },
  ], pending: 0 };
  if (path.endsWith("/scene-schema")) return {};
  if (path.startsWith("/api/studio/assets")) return [];
  throw Error(`Unexpected voice review API: ${path}`);
};
const button = text => [...document.querySelectorAll("button")].find(el => el.textContent.trim() === text);
const until = async check => { for (let i = 0; i < 200; i++) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 30)); } throw Error("Timed out waiting for voice selector"); };
const assert = (value, message) => { if (!value) throw Error(message); };
const change = async (element, value) => { element.value = value; element.dispatchEvent(new Event("change", { bubbles: true })); await new Promise(resolve => setTimeout(resolve, 50)); };
const voice = () => document.querySelector('[aria-label="Chọn giọng đọc"]');
try {
  createRoot(document.getElementById("root")).render(<MemoryRouter><EditorPage code="CH01" notify={() => {}} /></MemoryRouter>);
  await until(() => button("Cá nhân hóa")); button("Cá nhân hóa").click();
  await until(() => voice()?.value === "adam");
  assert(![...voice().options].some(option => option.textContent.includes("Mặc định theo nhân vật")), "Default-by-character option remains");
  const gender = document.querySelector('select[aria-label="Giới tính"]');
  assert(gender, "Gender control is missing");
  await change(gender, "FEMALE"); await until(() => voice()?.value === "ngoc-huyen");
  await change(gender, "MALE"); await until(() => voice()?.value === "adam");
  await change(voice(), "pham-tuyen");
  button("Lưu nháp").click(); await until(() => saved.scenes[0].variants?.["gender:MALE"]?.voice === "pham-tuyen");
  await until(() => !button("Lưu nháp")?.disabled && document.querySelector('.scene-save-state')?.textContent.includes("Đã lưu"));
  const off = [...document.querySelectorAll("label")].find(el => el.textContent.includes("Tắt giọng câu này"))?.querySelector("input");
  off.click(); await until(() => off.checked && voice()?.disabled); off.click(); await until(() => !off.checked && !voice()?.disabled);
  assert(voice()?.value === "adam", `Unmuted voice changed to ${voice()?.value}. Saved scene: ${JSON.stringify(saved.scenes[0])}`);
  const output = document.createElement("pre"); output.id = "production-result"; output.hidden = true; output.textContent = JSON.stringify({ status: "PASS", results: ["Resolved speaker voice, gender-specific voice, override persistence, removed default option, disabled selector while muted"] }); document.body.append(output);
} catch (error) {
  const output = document.createElement("pre"); output.id = "production-result"; output.textContent = JSON.stringify({ status: "FAIL", error: error.stack }); document.body.append(output);
}
