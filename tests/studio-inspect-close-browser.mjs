import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 }, isMobile: width < 600, hasTouch: width < 600 });
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(() => Boolean(window.studioNavigation));
    await page.evaluate(() => {
      const content = window.studioNavigation.content.CH04;
      content.initialMoney = 100;
      content.scenes = [
        { id: 'STAY', type: 'dialogue', title: 'Đích ban đầu', text: 'Đích ban đầu', nextSceneId: 'END' },
        { id: 'CHECK', type: 'conditional', condition: { all: [{ var: 'flag:opened', op: '==', value: true }, { var: 'money', op: '>=', value: 150 }] }, ifTrueSceneId: 'GOOD', ifFalseSceneId: 'BAD' },
        { id: 'GOOD', type: 'dialogue', title: 'Đúng cảnh đích', background: '/images/c1/scene/c1_cutscene_reading_manga.webp', text: 'Đã đóng và đi đúng nhánh.', nextSceneId: 'END' },
        { id: 'BAD', type: 'dialogue', title: 'Sai cảnh đích', text: 'Trạng thái chưa cập nhật.', nextSceneId: 'END' },
        { id: 'END', type: 'ending', title: 'Kết thúc' },
        { id: 'INTRO', type: 'inspect', title: 'Vùng bấm mới', background: '/images/c1/scene/c1_cutscene_reading_manga.webp', nextSceneId: 'STAY', requiredInspections: ['INFO'], inspect: { id: 'INFO', buttonText: 'Đọc thông tin', hotspot: { x: 20, y: 20, width: 40, height: 40 }, cards: [{ id: 'ONE', label: 'Mục một', text: 'Nội dung một' }, { id: 'TWO', label: 'Mục hai', text: 'Nội dung hai' }], setFlags: { opened: true }, moneyEvents: [{ eventId: 'gift', amount: 50 }] } },
      ];
    });
    await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
    await page.getByRole('button', { name: 'Cảnh 6: Vùng bấm mới', exact: true }).click();
    const openHotspot = () => page.getByRole('button', { name: 'Chọn vùng bấm ngay trên ảnh nền', exact: true }).click();
    const hotspot = page.locator('.hotspot-authoring-dialog');
    const toggle = root => root.getByRole('checkbox', { name: /Đóng cửa sổ này thì sang cảnh tiếp theo/ });
    const pickTarget = async (root, number) => {
      await root.getByRole('button', { name: 'Đóng xong thì đến cảnh', exact: true }).click();
      const picker = page.getByRole('dialog', { name: 'Đóng xong thì đến cảnh nào?', exact: true });
      assert.equal(await picker.getByRole('button', { name: /^Cảnh 6\b/ }).count(), 0, 'The current scene must not be offered as its own target');
      await picker.getByRole('button', { name: new RegExp(`^Cảnh ${number}\\b`) }).click();
      assert.match(await root.locator('.inspect-close-target').innerText(), new RegExp(`Cảnh ${number}`));
      assert.equal(await root.locator('.inspect-close-target .studio-thumb').count(), 1);
    };
    const save = async () => { await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click(); await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor(); return page.evaluate(() => window.studioNavigation.content.CH04.scenes.find(scene => scene.id === 'INTRO')); };
    await openHotspot();
    await toggle(hotspot).check();
    await pickTarget(hotspot, 2);
    await hotspot.getByRole('button', { name: 'Hủy', exact: true }).click();
    await openHotspot();
    assert.equal(await toggle(hotspot).isChecked(), false);
    await toggle(hotspot).check();
    await pickTarget(hotspot, 2);
    await hotspot.getByRole('button', { name: 'Áp dụng vùng bấm', exact: true }).click();
    let saved = await save();
    assert.equal(saved.inspect.autoNextSceneOnClose, true); assert.equal(saved.nextSceneId, 'CHECK');
    assert.deepEqual(saved.inspect.setFlags, { opened: true }); assert.equal(saved.inspect.cards.length, 2);
    const play = () => page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    const read = async () => {
      await page.locator('.vn-hotspot-region').click();
      const popup = page.locator('.ch5-dialog');
      assert.equal(await popup.getByRole('button', { name: 'Đóng', exact: true }).isDisabled(), true);
      await popup.getByRole('button', { name: 'Mục một', exact: true }).click();
      assert.equal(await popup.getByRole('button', { name: 'Đóng', exact: true }).isDisabled(), true);
      await popup.getByRole('button', { name: 'Mục hai', exact: true }).click();
      await popup.getByRole('button', { name: 'Đóng', exact: true }).click();
    };
    await play(); await read();
    await page.waitForFunction(() => document.querySelector('.vn-player')?.dataset.sceneId === 'GOOD');
    await page.locator('.vn-toolbar-left [aria-label="Quay lại trình soạn"]').click();
    const openContent = () => page.getByRole('button', { name: 'Mở và sửa: Đọc thông tin', exact: true }).click();
    const content = page.locator('.inspect-authoring-dialog');
    await openContent();
    await toggle(content).uncheck();
    await content.getByRole('button', { name: 'Áp dụng', exact: true }).click();
    saved = await save();
    assert.equal(saved.inspect.autoNextSceneOnClose, false); assert.equal(saved.nextSceneId, 'CHECK');
    await play(); await read();
    await page.locator('.ch5-modal').waitFor({ state: 'detached' });
    assert.equal(await page.locator('.vn-player').getAttribute('data-scene-id'), 'INTRO');
    await page.locator('.vn-toolbar-left [aria-label="Quay lại trình soạn"]').click();
    await openContent();
    await toggle(content).check();
    await pickTarget(content, 3);
    assert.match(await content.locator('.inspect-close-target .studio-thumb').getAttribute('style'), /c1_cutscene_reading_manga/);
    await content.getByRole('button', { name: 'Áp dụng', exact: true }).click();
    saved = await save();
    assert.equal(saved.inspect.autoNextSceneOnClose, true); assert.equal(saved.nextSceneId, 'GOOD');
    assert.equal(saved.inspect.cards[0].text, 'Nội dung một');
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: close-to-next toggle, destination selection, atomic apply/cancel, full reading gate, explicit link from last scene and fresh flags/money at automatic branch`);
    await context.close();
  }
} finally { await browser.close(); }
