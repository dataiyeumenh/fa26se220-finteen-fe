import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
mkdirSync('output/studio-hotspot-editing', { recursive: true });
const closeTo = (actual, expected, label, tolerance = 0.8) => assert.ok(Math.abs(actual - expected) < tolerance, `${label}: ${actual} versus ${expected}`);
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 }, isMobile: width < 600, hasTouch: width < 600 });
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.route('**/hotspot-fixture.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="500"><rect width="1000" height="500" fill="#dae9cf"/><rect x="200" y="125" width="400" height="225" rx="12" fill="#efca7a" stroke="#88682f" stroke-width="4"/><path d="M200 125L400 240L600 125" fill="none" stroke="#88682f" stroke-width="4"/></svg>' }));
    await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.evaluate(() => { window.studioNavigation.content.CH04.scenes = [
      { id: 'CH01_SC01_A', type: 'inspect', title: 'Phong bì trên ảnh nền', background: '/hotspot-fixture.svg', inspect: { id: 'ENVELOPE', buttonText: 'Mở phong bì', dataText: 'Nội dung của phong bì', setFlags: { envelope_opened: true } }, nextSceneId: 'END' },
      { id: 'END', type: 'ending', title: 'Kết thúc' },
    ]; });
    await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
    await page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.vn-stage img[alt="Ảnh nền cảnh"]')?.naturalWidth === 1000);
    const legacyStage = await page.locator('.vn-stage').boundingBox();
    const legacyHit = await page.locator('.vn-inspect-button').boundingBox();
    const legacy = {
      left: Math.max(0, legacyHit.x - legacyStage.x) / legacyStage.width * 100,
      top: Math.max(0, legacyHit.y - legacyStage.y) / legacyStage.height * 100,
      width: (Math.min(legacyStage.x + legacyStage.width, legacyHit.x + legacyHit.width) - Math.max(legacyStage.x, legacyHit.x)) / legacyStage.width * 100,
      height: (Math.min(legacyStage.y + legacyStage.height, legacyHit.y + legacyHit.height) - Math.max(legacyStage.y, legacyHit.y)) / legacyStage.height * 100,
    };
    await page.locator('.vn-toolbar-left [aria-label="Quay lại trình soạn"]').click();
    const open = () => page.getByRole('button', { name: /^(Chọn|Chỉnh) vùng bấm trên ảnh nền$/ }).click();
    await page.getByRole('button', { name: 'Chọn vùng bấm ngay trên ảnh nền', exact: true }).click();
    const dialog = page.locator('.hotspot-authoring-dialog');
    const canvas = dialog.locator('.hotspot-canvas');
    await dialog.getByRole('button', { name: 'Vẽ lại vùng', exact: true }).waitFor();
    await page.waitForFunction(() => { const box = document.querySelector('.hotspot-canvas')?.getBoundingClientRect(); return box && Math.abs(box.width / box.height - 2) < .01; });
    await canvas.scrollIntoViewIfNeeded();
    const bounds = await canvas.boundingBox();
    assert.ok(Math.abs(bounds.width / bounds.height - 2) < .01, 'Natural image ratio');
    const cdp = width < 600 ? await context.newCDPSession(page) : null;
    // Chromium rounds native touch positions to screen pixels on small images.
    const approximate = (actual, expected, label) => closeTo(actual, expected, label, cdp ? 2 : .8);
    const drag = async (from, to) => {
      if (cdp) {
        const point = (x, y) => [{ x, y, id: 1, radiusX: 1, radiusY: 1, force: 1 }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(from.x, from.y) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(to.x, to.y) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else { await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up(); }
    };
    const imagePoint = async (x, y) => { const box = await canvas.boundingBox(); return { x: box.x + box.width * x / 100, y: box.y + box.height * y / 100 }; };
    const values = () => dialog.locator('.hotspot-selection').evaluate(element => Object.fromEntries(['left', 'top', 'width', 'height'].map(key => [key, parseFloat(element.style[key])])));
    assert.equal(await dialog.locator('.hotspot-selection').getAttribute('data-region-source'), 'default');
    const initial = await values();
    for (const [key, number] of Object.entries(legacy)) closeTo(initial[key], number, `Legacy ${key}`, .1);
    assert.equal(await page.evaluate(() => Object.hasOwn(window.studioNavigation.content.CH04.scenes[0].inspect, 'hotspot')), false);
    await dialog.getByRole('button', { name: 'Vẽ lại vùng', exact: true }).click();
    await drag(await imagePoint(20, 25), await imagePoint(60, 70));
    let region = await values();
    assert.equal(await dialog.locator('.hotspot-previous').count(), 1);
    await dialog.getByRole('checkbox', { name: /Hiện vùng trước khi chỉnh/ }).uncheck();
    assert.equal(await dialog.locator('.hotspot-previous').count(), 0);
    await dialog.getByRole('checkbox', { name: /Hiện vùng trước khi chỉnh/ }).check();
    for (const [key, number] of Object.entries({ left: 20, top: 25, width: 40, height: 45 })) approximate(region[key], number, key);
    await drag(await imagePoint(40, 47), await imagePoint(50, 57));
    region = await values(); approximate(region.left, 30, 'Moved x'); approximate(region.top, 35, 'Moved y');
    let handle = await dialog.getByRole('button', { name: 'Đổi kích thước từ góc dưới phải', exact: true }).boundingBox();
    await drag({ x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, await imagePoint(90, 90));
    region = await values(); approximate(region.width, 60, 'Resized width'); approximate(region.height, 55, 'Resized height');
    handle = await dialog.getByRole('button', { name: 'Đổi kích thước từ góc trên trái', exact: true }).boundingBox();
    await drag({ x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, await imagePoint(25, 30));
    region = await values(); approximate(region.left, 25, 'NW x'); approximate(region.width, 65, 'NW width');
    const beforeFine = region.left;
    await dialog.getByRole('button', { name: 'Vùng bấm trên ảnh nền', exact: true }).focus();
    await page.keyboard.press('Alt+ArrowRight');
    region = await values(); closeTo(region.left - beforeFine, .2, 'Fine keyboard move', .01);
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
    await open();
    assert.equal(await dialog.locator('.hotspot-selection').getAttribute('data-region-source'), 'default', 'Cancel must restore the actual legacy region');
    await canvas.scrollIntoViewIfNeeded();
    await dialog.getByRole('button', { name: 'Vẽ lại vùng', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.hotspot-canvas img')?.naturalWidth === 1000);
    await drag(await imagePoint(60, 70), await imagePoint(20, 25));
    await page.screenshot({ path: `output/studio-hotspot-editing/selection-${width}.png`, animations: 'disabled' });
    assert.equal(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), true);
    await dialog.getByRole('button', { name: 'Áp dụng vùng bấm', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
    await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor();
    const saved = await page.evaluate(() => window.studioNavigation.content.CH04.scenes[0]);
    for (const [key, number] of Object.entries({ x: 20, y: 25, width: 40, height: 45 })) approximate(saved.inspect.hotspot[key], number, `Saved ${key}`);
    assert.deepEqual(saved.inspect.setFlags, { envelope_opened: true }); assert.equal(saved.nextSceneId, 'END');
    await open();
    assert.equal(await dialog.locator('.hotspot-selection').getAttribute('data-region-source'), 'saved');
    const reopened = await values();
    closeTo(reopened.left, saved.inspect.hotspot.x, 'Reopened saved x', .01);
    closeTo(reopened.width, saved.inspect.hotspot.width, 'Reopened saved width', .01);
    assert.equal(await dialog.locator('.hotspot-previous').count(), 0);
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
    await page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.vn-stage img[alt="Ảnh nền cảnh"]')?.naturalWidth === 1000);
    const game = page.locator('.vn-hotspot-region'); await game.waitFor();
    const stage = await page.locator('.vn-stage').boundingBox(), hit = await game.boundingBox();
    closeTo((hit.x - stage.x) / stage.width * 100, saved.inspect.hotspot.x, 'Player x', .1); closeTo((hit.y - stage.y) / stage.height * 100, saved.inspect.hotspot.y, 'Player y', .1); closeTo(hit.width / stage.width * 100, saved.inspect.hotspot.width, 'Player width', .1); closeTo(hit.height / stage.height * 100, saved.inspect.hotspot.height, 'Player height', .1);
    await page.mouse.click(stage.x + stage.width * 0.05, stage.y + stage.height * 0.05);
    assert.equal(await page.locator('.vn-inspect-paper').count(), 0);
    await game.click();
    assert.match(await page.locator('.vn-inspect-paper').innerText(), /Nội dung của phong bì/);
    await page.locator('.vn-inspect-done').click();
    await page.locator('.vn-toolbar-left [aria-label="Quay lại trình soạn"]').click();
    await open();
    await dialog.getByRole('button', { name: 'Bỏ vùng đã chọn', exact: true }).click();
    await dialog.getByRole('button', { name: 'Áp dụng vùng bấm', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
    await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor();
    assert.equal(await page.evaluate(() => Object.hasOwn(window.studioNavigation.content.CH04.scenes[0].inspect, 'hotspot')), false);
    await page.getByRole('button', { name: 'Mở và sửa: Mở phong bì', exact: true }).click();
    await page.getByRole('tab', { name: 'Vùng bấm trên ảnh nền', exact: true }).click();
    assert.equal(await page.locator('.inspect-authoring-dialog .hotspot-designer').count(), 1);
    await page.locator('.inspect-authoring-dialog').getByRole('button', { name: 'Hủy', exact: true }).click();
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: ${cdp ? 'native touch' : 'mouse'} drawing, moving, corner resizing, fine keys, cancel/save/remove and matching hit region in real game`);
    await context.close();
  }
} finally { await browser.close(); }
