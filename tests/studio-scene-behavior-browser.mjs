import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
mkdirSync('output/studio-scene-behavior', { recursive: true });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 }, isMobile: width < 600, hasTouch: width < 600 });
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.studioNavigation.content.CH04.initialStats = { SAVING: 50 }; window.studioNavigation.content.CH04.scenes = [
      { id: 'INTRO', type: 'dialogue', title: 'Tìm hiểu công việc', text: 'Hãy đọc bảng so sánh.', nextSceneId: 'CHECK', inspect: { id: 'INFO', buttonText: 'Xem bảng so sánh', dataText: 'So sánh thời gian và thu nhập.' }, knowledgeUnits: ['existing_unit'], customData: { keep: true } },
      { id: 'CHECK', type: 'conditional', condition: { all: [{ var: 'flag:da_tim_hieu_cong_viec', op: '==', value: true }, { var: 'SAVING', op: '>=', value: 55 }] }, ifTrueSceneId: 'GOOD', ifFalseSceneId: 'BAD' },
      { id: 'GOOD', type: 'ending', title: 'Đã ghi nhớ đúng' }, { id: 'BAD', type: 'ending', title: 'Chưa ghi nhớ' },
    ]; });
    await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
    const open = () => page.getByRole('button', { name: 'Khi trẻ chơi cảnh này', exact: true }).click();
    await open();
    const dialog = page.locator('.scene-behavior-dialog');
    assert.equal(await dialog.getByRole('heading', { name: 'Khi trẻ chơi cảnh này' }).count(), 1);
    assert.equal(await dialog.locator('select').count(), 0, 'Initial screen should show goals rather than a technical field dropdown');
    assert.equal(await dialog.getByText('Đổi lời thoại theo thị trường', { exact: true }).count(), 0);
    await page.screenshot({ path: `output/studio-scene-behavior/overview-${width}.png`, animations: 'disabled' });
    const section = title => dialog.locator('details.behavior-section').filter({ has: page.locator('summary strong', { hasText: title }) }).first();
    const enable = async title => { const part = section(title); await part.locator(':scope > summary').click(); await part.getByLabel('Sử dụng thiết lập này cho cảnh', { exact: true }).check(); return part; };
    const memory = await enable('Ghi nhớ việc trẻ đã làm');
    await memory.getByLabel('Tên việc cần ghi nhớ', { exact: true }).fill('Đã tìm hiểu công việc');
    await memory.getByRole('button', { name: 'Thêm việc', exact: true }).click();
    assert.match(await memory.locator('.behavior-result').innerText(), /bấm Tiếp tục.*đã làm/);
    const stats = await enable('Thay đổi chỉ số khi đi tiếp');
    await stats.getByLabel('Thay đổi SAVING', { exact: true }).fill('5');
    assert.match(await stats.locator('.behavior-result').innerText(), /Tiết kiệm \+5/);
    const inspections = await enable('Yêu cầu mở thông tin trước khi đi tiếp');
    await inspections.getByRole('checkbox', { name: /Xem bảng so sánh/ }).check();
    await page.screenshot({ path: `output/studio-scene-behavior/edit-${width}.png` });
    assert.equal(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1), true);
    await dialog.getByRole('button', { name: 'Áp dụng cho cảnh', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
    await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor();
    const saved = await page.evaluate(() => window.studioNavigation.content.CH04.scenes[0]);
    assert.deepEqual(saved.setFlags, { da_tim_hieu_cong_viec: true });
    assert.deepEqual(saved.effects, { SAVING: 5 });
    assert.deepEqual(saved.requiredInspections, ['INFO']);
    assert.deepEqual(saved.knowledgeUnits, ['existing_unit']);
    assert.deepEqual(saved.customData, { keep: true });
    await open();
    await section('Ghi nhớ việc trẻ đã làm').locator(':scope > summary').click();
    await section('Ghi nhớ việc trẻ đã làm').getByLabel('Sử dụng thiết lập này cho cảnh', { exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
    await open();
    await section('Ghi nhớ việc trẻ đã làm').locator(':scope > summary').click();
    assert.equal(await section('Ghi nhớ việc trẻ đã làm').getByLabel('Sử dụng thiết lập này cho cảnh', { exact: true }).isChecked(), true);
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
    await page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    const next = page.locator('.vn-dialogue-next');
    assert.equal(await next.count(), 0);
    await page.getByRole('button', { name: 'Xem bảng so sánh', exact: true }).click();
    await page.locator('.vn-inspect-done').click();
    await next.waitFor();
    await next.click();
    await page.getByRole('button', { name: 'Đã hiểu', exact: true }).click();
    await page.getByRole('heading', { name: 'Đã ghi nhớ đúng', exact: true }).waitFor();
    await page.locator('.vn-toolbar-left [aria-label="Quay lại trình soạn"]').click();
    await open();
    await section('Thay đổi chỉ số khi đi tiếp').locator(':scope > summary').click();
    await section('Thay đổi chỉ số khi đi tiếp').getByLabel('Sử dụng thiết lập này cho cảnh', { exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Áp dụng cho cảnh', exact: true }).click();
    await page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    await page.getByRole('button', { name: 'Xem bảng so sánh', exact: true }).click();
    await page.locator('.vn-inspect-done').click();
    await next.click();
    await page.getByRole('heading', { name: 'Chưa ghi nhớ', exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: clear goals, contextual fields, flags, scores, inspection gate, cancellation, preserved data and real game branch`);
    await context.close();
  }
} finally { await browser.close(); }
