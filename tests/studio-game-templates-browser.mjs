import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { createGame, gamePresets, GAME_LABELS } from '../src/features/studio/gameAuthoring.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${base}/tests/fixtures/studio-game-preview-browser.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.previewQA);
  let i = 0;
  for (const kind of Object.keys(GAME_LABELS)) for (const preset of gamePresets(kind)) {
    const id = `GAME_${i++}`;
    await page.evaluate(({ game, id }) => {
      window.previewQA.data.scenes = [{ id, type: 'minigame', game, nextSceneId: 'END' }, { id: 'END', type: 'ending' }];
      window.previewQA.mountDirect(id);
    }, { game: createGame(kind, `${id}_CONTENT`, preset.key), id });
    await page.locator(`.vn-player[data-scene-id="${id}"]`).waitFor();
    await page.waitForTimeout(150);
    assert.deepEqual(errors, [], `${kind}/${preset.label} failed to mount`);
    assert.equal(await page.locator('.vn-player').innerText().then(text => text.includes('Loại mini-game chưa được hỗ trợ')), false);
    console.log(`PASS: ${kind} / ${preset.label}`);
  }
  assert.deepEqual(await page.evaluate(() => window.previewQA.calls), []);
  assert.equal(await page.evaluate(() => window.previewQA.checkStorage()), true);
} finally { await browser.close(); }
