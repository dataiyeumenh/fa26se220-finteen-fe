import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { journeyDemoProgress } from "../src/pages/Kid/Dashboard/api/kidJourneyMock.js";

test("guest demo offers only chapter 1 and learners never render a player before progress is loaded", async () => {
  const demo = await readFile("src/features/workspace/KidPages.jsx", "utf8");
  const guard = await readFile("src/features/workspace/Guards.jsx", "utf8");
  const map = await readFile("src/pages/Kid/Dashboard/components/GameMapReal.jsx", "utf8");
  assert.match(demo, /to="\/dashboard\/demo\/play\?chapter=1"/);
  assert.doesNotMatch(demo, /to="\/dashboard\/demo\/play\?chapter=[2-8]"/);
  assert.match(demo, /to="\/dashboard\/plans"/);
  assert.ok(guard.indexOf("if (progress.loading)") < guard.indexOf("const entitled = canAccessChapter"));
  assert.match(guard, /canPlayJourneyChapter\(progress\.state, chapter\)/);
  assert.match(map, /className=\{`atlas-stop \$\{status\}`\}/);
  assert.match(map, /disabled=\{locked && !canOpenPostTest\}/);
});

test("journey preview has completed, current and upcoming chapters with consistent progress", () => {
  const chapters = Array.from({ length: 8 }, (_, i) => journeyDemoProgress(i + 1));
  assert.equal(chapters.filter((c) => c.status === "completed").length, 2);
  assert.equal(chapters.filter((c) => c.status === "current").length, 1);
  assert.equal(chapters.reduce((sum, c) => sum + c.lessonsCompleted, 0), 12);
});

test("Studio validation messages preserve exact Vietnamese text", async () => {
  const studio = await readFile("src/features/studio/studioClient.js", "utf8");
  const assets = await readFile("src/features/studio/assetsApi.js", "utf8");
  assert.ok(studio.includes("Đường dẫn Studio không hợp lệ."));
  assert.ok(assets.includes("Chọn ảnh PNG, JPEG hoặc WebP, tối đa 5 MB."));
});
