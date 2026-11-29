import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
const image = '/images/c1/scene/c1_cutscene_reading_manga.webp';
const personalImage = '/images/c1/teo/c1_teo_neutral.webp';
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 }, isMobile: width < 600, hasTouch: width < 600 });
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(() => Boolean(window.studioNavigation));
    await page.evaluate(({ image, personalImage }) => { window.studioNavigation.content.CH04.scenes = [
      { id: 'INTRO', title: 'Nội dung theo bé', type: 'inspect', background: image, variants: { 'gender:MALE': { background: personalImage } }, inspect: { id: 'INFO', buttonText: 'Bấm xem gốc', dataText: 'Thông tin gốc', popupImage: image, hotspot: { x: 20, y: 20, width: 30, height: 25 }, setFlags: { read: true }, variants: { 'interest:SPORT': { buttonText: 'Bấm xem thể thao', dataText: 'Riêng thể thao' }, 'interest:MUSIC': { dataText: 'Riêng âm nhạc' } } }, nextSceneId: 'NEXT' },
      { id: 'NEXT', title: 'Mẹ giải thích', type: 'dialogue', background: image, text: 'Cảnh kế tiếp', nextSceneId: 'END' },
      { id: 'OTHER', title: 'Đích khác', type: 'dialogue', background: image, text: 'Đích khác', nextSceneId: 'END' },
      { id: 'END', title: 'Kết thúc', type: 'ending' },
    ]; }, { image, personalImage });
    await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
    const content = page.locator('.inspect-authoring-dialog');
    const preview = content.locator('.inspect-visual-preview');
    const open = label => page.getByRole('button', { name: `Mở và sửa: ${label}`, exact: true }).click();
    const apply = () => content.getByRole('button', { name: 'Áp dụng', exact: true }).click();
    const save = async () => { await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click(); await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor(); return page.evaluate(() => window.studioNavigation.content.CH04.scenes[0]); };
    await open('Bấm xem gốc');
    await content.getByLabel('Chữ trên nút mở thông tin', { exact: true }).fill('Nút gốc mới');
    await preview.getByRole('button', { name: 'Sửa thông tin khi mở', exact: true }).click();
    await content.getByRole('textbox', { name: 'Sửa thông tin khi mở', exact: true }).fill('Nội dung gốc mới');
    await apply(); await save();
    await page.getByRole('button', { name: 'Cá nhân hóa', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Sửa trên giao diện game', exact: true }).isEnabled(), true);
    await open('Bấm xem thể thao');
    assert.match(await content.locator('.inspect-scope-note').innerText(), /Thể thao/);
    assert.match(await preview.locator('.vn-inspect-note').innerText(), /Riêng thể thao/);
    await content.getByLabel('Chữ trên nút mở thông tin', { exact: true }).fill('Nút riêng thể thao');
    await preview.getByRole('button', { name: 'Sửa thông tin khi mở', exact: true }).click();
    await content.getByRole('textbox', { name: 'Sửa thông tin khi mở', exact: true }).fill('Thông tin thể thao mới');
    await apply();
    let saved = await save();
    assert.equal(saved.inspect.buttonText, 'Nút gốc mới'); assert.equal(saved.inspect.dataText, 'Nội dung gốc mới');
    assert.equal(saved.inspect.variants['interest:SPORT'].buttonText, 'Nút riêng thể thao');
    assert.equal(saved.inspect.variants['interest:SPORT'].dataText, 'Thông tin thể thao mới');
    assert.equal(saved.inspect.variants['interest:MUSIC'].dataText, 'Riêng âm nhạc');
    assert.equal(saved.variants['gender:MALE'].background, personalImage);
    await page.getByRole('combobox', { name: 'Sở thích', exact: true }).selectOption('MUSIC');
    await page.getByRole('button', { name: 'Mở và sửa: Nút gốc mới', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Chọn vùng bấm ngay trên ảnh nền', exact: true }).click();
    const hotspot = page.locator('.hotspot-authoring-dialog');
    assert.match(await hotspot.locator('.inspect-scope-note').innerText(), /dùng chung cho mọi bé/);
    assert.equal(await hotspot.locator('.hotspot-canvas img').getAttribute('src'), personalImage);
    await hotspot.locator('.hotspot-precision > summary').click();
    await hotspot.getByLabel('Vị trí ngang vùng bấm (%)', { exact: true }).fill('35');
    await hotspot.getByRole('checkbox', { name: /Đóng cửa sổ này thì sang cảnh tiếp theo/ }).check();
    await hotspot.getByRole('button', { name: 'Đóng xong thì đến cảnh', exact: true }).click();
    await page.getByRole('dialog', { name: 'Đóng xong thì đến cảnh nào?', exact: true }).getByRole('button', { name: /^Cảnh 3\b/ }).click();
    await hotspot.getByRole('button', { name: 'Áp dụng vùng bấm', exact: true }).click();
    saved = await save();
    assert.equal(saved.inspect.hotspot.x, 35); assert.equal(saved.inspect.autoNextSceneOnClose, true); assert.equal(saved.nextSceneId, 'OTHER');
    assert.deepEqual(saved.inspect.setFlags, { read: true });
    assert.deepEqual(Object.keys(saved.inspect.variants['interest:SPORT']).sort(), ['buttonText', 'dataText']);
    await page.getByRole('button', { name: 'Bản gốc', exact: true }).click();
    await page.getByRole('button', { name: 'Chọn vùng bấm ngay trên ảnh nền', exact: true }).click();
    assert.equal(await hotspot.getByRole('checkbox', { name: /Đóng cửa sổ này thì sang cảnh tiếp theo/ }).isChecked(), true);
    assert.match(await hotspot.locator('.inspect-close-target').innerText(), /Cảnh 3.*Đích khác/);
    await hotspot.locator('.hotspot-precision > summary').click();
    assert.equal(await hotspot.getByLabel('Vị trí ngang vùng bấm (%)', { exact: true }).inputValue(), '35');
    await hotspot.getByRole('button', { name: 'Hủy', exact: true }).click();
    await page.getByRole('button', { name: 'Cá nhân hóa', exact: true }).click();
    await page.getByRole('combobox', { name: 'Sở thích', exact: true }).selectOption('SPORT');
    await open('Nút riêng thể thao');
    assert.equal(await content.getByRole('checkbox', { name: /Đóng cửa sổ này thì sang cảnh tiếp theo/ }).isChecked(), true);
    assert.match(await content.locator('.inspect-close-target').innerText(), /Cảnh 3.*Đích khác/);
    await content.getByLabel('Chữ trên nút mở thông tin', { exact: true }).fill('');
    assert.match(await preview.locator('.vn-inspect-title').innerText(), /Nút gốc mới/);
    await apply();
    saved = await save();
    assert.equal(saved.inspect.variants['interest:SPORT'].buttonText, undefined);
    assert.equal(saved.inspect.variants['interest:SPORT'].dataText, 'Thông tin thể thao mới');
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: same controls in both modes, private text isolation, base inheritance/reset, shared hotspot/routes/close behavior and personal background preview`);
    await context.close();
  }
} finally { await browser.close(); }
