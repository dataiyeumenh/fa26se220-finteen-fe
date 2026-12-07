import assert from "node:assert/strict";
import { createServer } from "vite";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const autoRefresh = process.argv[2] === "auto-refresh";
const packQuantity = process.argv[2] === "pack-quantity";
const archive = process.argv[2] === "archive";
const endingReport = process.argv[2] === "ending-report";
const payment = process.argv[2] === "payment";
const parentQuiz = process.argv[2] === "parent-quiz";
const learnerReport = process.argv[2] === "learner-report";
const classReport = process.argv[2] === "class-report";
const authTabs = process.argv[2] === "auth-tabs";
const confirm = process.argv[2] === "confirm";
const kidPostTest = process.argv[2] === "kid-post-test";
const studioPostTest = process.argv[2] === "studio-post-test";
const reviewFixture = ["quiz-ui-review", "quiz-timing-browser", "quiz-results-browser", "studio-voice-selector-review"].includes(process.argv[2]) ? process.argv[2] : null;
const folder = path.resolve(reviewFixture ? `output/${reviewFixture}` : studioPostTest ? "output/studio-post-test" : autoRefresh ? "output/auto-refresh" : packQuantity ? "output/pack-quantity" : archive ? "output/archive" : kidPostTest ? "output/kid-post-test" : confirm ? "output/confirm" : authTabs ? "output/auth-tabs" : classReport ? "output/class-report" : learnerReport ? "output/learner-report" : parentQuiz ? "output/parent-quiz" : payment ? "output/payment" : endingReport ? "output/ending-report" : "output/pr3");
const fixture = reviewFixture ? `${reviewFixture}.html` : studioPostTest ? "studio-post-test-browser.html" : autoRefresh ? "auto-refresh-browser.html" : packQuantity ? "pack-quantity-browser.html" : archive ? "archive-browser.html" : kidPostTest ? "kid-post-test-browser.html" : confirm ? "confirm-browser.html" : authTabs ? "auth-tabs-browser.html" : classReport ? "class-report-browser.html" : learnerReport ? "learner-report-browser.html" : parentQuiz ? "parent-quiz-browser.html" : payment ? "payment-browser.html" : endingReport ? "ending-report-browser.html" : "production-cleanup-browser.html";
mkdirSync(folder, { recursive: true });
const isolatedCache = autoRefresh || archive ? {
  cacheDir: path.join(folder, `vite-cache-${process.pid}`),
  optimizeDeps: { noDiscovery: true, include: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client', 'react-router-dom', 'lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-slot', 'class-variance-authority', 'clsx', 'tailwind-merge', 'recharts', 'qrcode'] },
} : {};
const server = await createServer({ ...isolatedCache, server: { host: "127.0.0.1", port: 5197, strictPort: true, hmr: false, watch: null } });
await server.listen();
try {
  const child = spawn(process.env.BROWSER_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe", [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    `--user-data-dir=${path.join(folder, `profile-${process.pid}`)}`, `--window-size=${process.env.BROWSER_WINDOW_SIZE || "390,844"}`, "--virtual-time-budget=60000", "--dump-dom",
    `http://127.0.0.1:5197/tests/fixtures/${fixture}`,
  ], { windowsHide: true });
  let html = "", stderr = "";
  child.stdout.on("data", (chunk) => { html += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  const timeout = setTimeout(() => child.kill(), autoRefresh || archive ? 180000 : 90000);
  try {
    await new Promise((resolve, reject) => { child.on("error", reject); child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(stderr.slice(-1500)))); });
  } finally {
    clearTimeout(timeout);
    child.stdin.destroy(); child.stdout.destroy(); child.stderr.destroy();
  }
  writeFileSync(path.join(folder, "browser.html"), html);
  const encoded = html.match(/<pre id="production-result"[^>]*>([\s\S]*?)<\/pre>/)?.[1];
  const decoded = encoded?.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  assert.ok(decoded?.startsWith("{"), decoded || stderr.slice(-800));
  const result = JSON.parse(decoded);
  writeFileSync(path.join(folder, "browser.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  assert.equal(result.status, "PASS");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  server.httpServer?.closeAllConnections();
  const shutdownTimeout = setTimeout(() => process.exit(process.exitCode ?? 0), 10000);
  shutdownTimeout.unref();
  await server.close();
  clearTimeout(shutdownTimeout);
}
process.exit(process.exitCode ?? 0);
