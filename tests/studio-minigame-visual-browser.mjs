import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GAME_LABELS, gamePresets } from '../src/features/studio/gameAuthoring.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  page.setDefaultTimeout(15000);
  const errors = [], writes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.method() !== 'GET' && request.url().includes('/api/')) writes.push(request.url()); });
  await page.goto(`${base}/tests/fixtures/studio-minigame-visual-browser.html`, { timeout: 60000 });
  await page.waitForFunction(() => !!window.minigameVisualQA);
  for (const kind of Object.keys(GAME_LABELS)) for (const preset of gamePresets(kind)) {
    await page.evaluate(({ kind, preset }) => window.minigameVisualQA.mount(kind, preset), { kind, preset: preset.key });
    const frame = page.frameLocator('iframe[title="Màn chơi mini-game"]');
    await frame.locator('.vn-player').waitFor();
    await frame.locator('.vn-minigame-host > *').first().waitFor();
    assert.ok((await frame.locator('.vn-player').innerText()).length > 20, `${kind} should render actual game`);
    await page.getByRole('button', { name: 'Thử thao tác', exact: true }).click();
    await page.getByRole('button', { name: 'Chơi lại', exact: true }).click();
    await page.getByRole('button', { name: 'Thôi', exact: true }).click();
    console.log(`PASS visual frame ${kind}/${preset.key}`);
  }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1050 });
    await page.evaluate(() => window.minigameVisualQA.mount('NEED_WANT'));
    const frame = page.frameLocator('iframe[title="Màn chơi mini-game"]');
    await frame.locator('.vn-player').waitFor();
    const title = frame.getByText('Cần hay Muốn?', { exact: true }).first();
    await title.click();
    await page.getByLabel('Nội dung đang chọn').fill('Tiêu đề vừa sửa');
    await frame.getByText('Tiêu đề vừa sửa', { exact: true }).waitFor();
    const item = frame.locator('.nw-item').first();
    await item.locator('.nw-item-label').count().then(async count => {
      if (count) await item.locator('.nw-item-label').click();
      else await item.click();
    });
    assert.equal(await item.getAttribute('aria-pressed'), 'false', 'editing must not select a game answer');
    await page.getByRole('button', { name: 'Thử thao tác', exact: true }).click();
    await item.click();
    assert.equal(await item.getAttribute('aria-pressed'), 'true', 'try mode must run real game interactions');
    await page.getByRole('button', { name: 'Chọn chữ / ảnh để sửa', exact: true }).click();
    await page.screenshot({ path: join(tmpdir(), `studio-minigame-visual-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
    assert.equal(await page.evaluate(() => window.minigameVisualQA.saved.texts.heading), 'Tiêu đề vừa sửa');
    await page.evaluate(() => window.minigameVisualQA.mount('NEED_WANT', undefined, { interest: 'SPORT' }));
    await page.frameLocator('iframe').getByText('Cần hay Muốn?', { exact: true }).first().click();
    await page.getByLabel('Nội dung đang chọn').fill('Riêng thể thao');
    const scope = page.getByRole('combobox', { name: 'Sở thích đang chỉnh', exact: true });
    assert.equal(await scope.inputValue(), 'SPORT');
    await scope.selectOption('MUSIC');
    await page.frameLocator('iframe').getByText('Cần hay Muốn?', { exact: true }).first().click();
    await page.getByLabel('Nội dung đang chọn').fill('Riêng âm nhạc');
    await scope.selectOption('SPORT');
    await page.frameLocator('iframe').getByText('Riêng thể thao', { exact: true }).waitFor();
    await scope.selectOption('');
    await page.frameLocator('iframe').getByText('Cần hay Muốn?', { exact: true }).first().waitFor();
    await scope.selectOption('MUSIC');
    await page.frameLocator('iframe').getByText('Riêng âm nhạc', { exact: true }).waitFor();
    await page.getByRole('tab', { name: 'Theo bé', exact: true }).click();
    assert.equal(await page.getByLabel('Sở thích áp dụng', { exact: true }).inputValue(), 'MUSIC');
    await page.getByLabel('Sở thích áp dụng', { exact: true }).selectOption('ART');
    await page.getByRole('tab', { name: 'Sửa trên giao diện game', exact: true }).click();
    assert.equal(await scope.inputValue(), 'ART');
    for (const interest of ['SPORT', 'GAME', 'MUSIC', 'ANIME', 'ART', 'TECH', 'FASHION', 'TRIP']) {
      await scope.selectOption(interest);
      await page.frameLocator('iframe').locator('.nw-game').waitFor();
    }
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
    const saved = await page.evaluate(() => window.minigameVisualQA.saved);
    assert.equal(saved.title, 'Cần hay Muốn?');
    assert.equal(saved.texts.variants['interest:SPORT'].heading, 'Riêng thể thao');
    assert.equal(saved.texts.variants['interest:MUSIC'].heading, 'Riêng âm nhạc');
    assert.equal(saved.texts.heading, undefined, 'switching interest must not overwrite the base');
    console.log(`PASS click/live edit/apply/personalization ${width}px`);
  }
  await page.evaluate(() => window.minigameVisualQA.mount('NEED_WANT'));
  await page.getByRole('button', { name: 'Chơi lại', exact: true }).waitFor();
  await page.getByPlaceholder('Tên thẻ, tiêu đề, hướng dẫn…').fill('Ảnh trên màn chơi');
  const imageEntry = page.locator('.studio-mgv-fields button').filter({ hasText: 'Ảnh trên màn chơi' }).first();
  await imageEntry.click();
  await page.getByRole('button', { name: 'Chọn ảnh khác', exact: true }).click();
  assert.equal(await page.locator('.studio-mgv-selected img').getAttribute('src'), '/images/qa-replacement.webp');
  await page.getByRole('button', { name: 'Thôi', exact: true }).click();
  assert.equal(await page.evaluate(() => window.minigameVisualQA.saved.texts.variants['interest:SPORT'].heading), 'Riêng thể thao', 'cancel must not apply image changes');

  await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { timeout: 60000 });
  await page.waitForFunction(() => !!window.studioNavigation);
  await page.evaluate(async () => {
    const { createGame } = await import('/src/features/studio/gameAuthoring.js');
    window.studioNavigation.content.CH04.scenes = [{ id: 'GAME', type: 'minigame', game: createGame('NEED_WANT', 'GAME_CONTENT') }, { id: 'END', type: 'ending' }];
  });
  await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
  await page.locator('.stage-card').getByRole('button', { name: 'Sửa trên giao diện game', exact: true }).click();
  await page.frameLocator('iframe').locator('.nw-game').waitFor();
  await page.getByRole('button', { name: 'Thôi', exact: true }).click();
  console.log('PASS actual Editor entry and cancel');
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, []);
} finally { await browser.close(); }
