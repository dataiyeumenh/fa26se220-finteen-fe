import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { milestones } from "../src/pages/Kid/Dashboard/journeyStages.js";

test("guest demo enters day one without chapter selection", async () => {
  const demo = await readFile("src/features/workspace/KidPages.jsx", "utf8");
  assert.ok(demo.includes('to="/dashboard/demo/play"'));
  assert.doesNotMatch(demo, /chapter=/);
  const api = await readFile("src/pages/Kid/Dashboard/api/runApi.js", "utf8");
  assert.ok(api.includes('auth.publicRequest("/api/play/demo"'));
});

test("the four stages cover 14 days without revealing future events", () => {
  assert.deepEqual(milestones.map(s => [s.first, s.last, s.title]), [
    [1, 3, "Người lạ cho tiền"], [4, 7, "Vào nhóm"], [8, 11, "Tiền của ai"], [12, 14, "Ngày hội"],
  ]);
  assert.ok(milestones.every(stage => !("description" in stage)));
});

test("Studio validation messages preserve exact Vietnamese text", async () => {
  const studio = await readFile("src/features/studio/studioClient.js", "utf8");
  const assets = await readFile("src/features/studio/assetsApi.js", "utf8");
  assert.ok(studio.includes("Đường dẫn Studio không hợp lệ."));
  assert.ok(assets.includes("Chọn ảnh PNG, JPEG hoặc WebP, tối đa 5 MB."));
});
