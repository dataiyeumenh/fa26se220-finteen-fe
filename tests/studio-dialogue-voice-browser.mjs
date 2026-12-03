// AI and worker responses are controlled fixtures; audio playback uses a local WAV.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const base = process.env.STUDIO_TEST_BASE || 'http://127.0.0.1:5199';
const audio = Buffer.alloc(8044, 128);
audio.fill(0, 0, 44); audio.write('RIFF'); audio.writeUInt32LE(8036, 4); audio.write('WAVE', 8); audio.write('fmt ', 12);
audio.writeUInt32LE(16, 16); audio.writeUInt16LE(1, 20); audio.writeUInt16LE(1, 22); audio.writeUInt32LE(8000, 24); audio.writeUInt32LE(8000, 28); audio.writeUInt16LE(1, 32); audio.writeUInt16LE(8, 34); audio.write('data', 36); audio.writeUInt32LE(8000, 40);
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.route('**/assets/v/qa*.mp3', route => route.fulfill({ contentType: 'audio/wav', body: audio }));
    await page.goto(`${base}/tests/fixtures/studio-editor-navigation-browser.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !!window.studioNavigation);
    await page.evaluate(async () => {
      const { previewPersonalization } = await import('/src/features/studio/variantOps.js');
      const state = window.studioNavigation;
      state.content.CH04.scenes = [{ id: 'INTRO', type: 'dialogue', speaker: 'An', speakerId: 'AN', voice: 'adam', text: 'Tai nghe giá 250.000đ', spokenText: 'Cách đọc cũ', voiceUrl: 'https://kidzeconomy.com.vn/finteen/assets/v/qaold.mp3', characters: [], nextSceneId: 'END', variants: {
        'interest:SPORT': { text: 'Giày giá 250.000đ', spokenText: 'Giày cũ giá hai trăm năm mươi nghìn đồng' },
        'interest:MUSIC': { text: 'Đàn giá 250.000đ' },
        'gender:FEMALE': { voice: 'ngoc-huyen' },
      } }, { id: 'END', type: 'ending' }];
      state.voiceQA = { renders: 0, suggestions: 0, polling: 0, pending: false, clips: {}, failSuggest: false, failRender: false };
      const q = state.voiceQA;
      const lines = () => {
        const all = [{}, { interest: 'SPORT' }, { interest: 'MUSIC' }, { gender: 'FEMALE' }, { gender: 'FEMALE', interest: 'SPORT' }, { gender: 'FEMALE', interest: 'MUSIC' }].map(answers => previewPersonalization(state.content.CH04, answers).scenes[0]).filter(scene => scene.voice !== 'off');
        return [...new Map(all.map(scene => {
          const readText = scene.spokenText || scene.text;
          const profile = scene.voice || 'adam';
          const identity = JSON.stringify([readText, profile]);
          if (!q.clips[identity]) q.clips[identity] = { sceneId: 'INTRO', speakerId: 'AN', readText, profile, status: 'MISSING', key: `qa${Object.keys(q.clips).length}` };
          return [identity, q.clips[identity]];
        })).values()];
      };
      state.requestOverride = async (path, options) => {
        if (path.endsWith('/voice/suggest')) {
          q.suggestions++;
          if (q.failSuggest) throw Error('AI đang bận, hãy thử lại');
          const text = state.content.CH04.scenes[0].text;
          return { aiCalls: 1, suggestions: [{ sceneId: 'INTRO', text, suggestion: `${text.replace('250.000đ', 'hai trăm năm mươi nghìn đồng')}.`, reasons: ['Số tiền'] }] };
        }
        if (!path.endsWith('/voice')) return undefined;
        if (options.method === 'POST') {
          if (q.failRender) throw Error('Máy sinh giọng chưa sẵn sàng');
          q.renders++; q.polling = 0; q.pending = true;
          const missing = lines().filter(item => item.status !== 'READY');
          missing.forEach(item => { item.status = 'PENDING'; });
          return { queued: missing.length, alreadyPending: 0, dispatched: true };
        }
        if (q.pending && ++q.polling > 1) { Object.values(q.clips).forEach(item => { if (item.status === 'PENDING') item.status = 'READY'; }); q.pending = false; }
        const items = lines();
        return { items, pending: items.filter(item => item.status === 'PENDING').length, missing: items.filter(item => item.status === 'MISSING').length, ready: items.filter(item => item.status === 'READY').length, failed: 0 };
      };
    });
    await page.getByRole('link', { name: 'Mở CH04', exact: true }).click();
    const ai = page.getByRole('button', { name: 'Gợi ý cách đọc (AI)', exact: true });
    const generate = () => page.locator('.scene-editor-tool-group').getByRole('button', { name: /Sinh giọng đọc|Đang sinh.*câu/ });
    const reading = page.getByLabel('Cách đọc cho giọng', { exact: true });
    const currentAudio = page.locator('.scene-current-voice audio');
    const hints = page.locator('.studio-voice-panel--hints');
    const save = async () => {
      await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
      await page.locator('.scene-save-state').filter({ hasText: 'Đã lưu' }).waitFor();
      await ai.waitFor();
    };
    await page.locator('textarea.stage-text').fill('Tai nghe mới giá 250.000đ');
    assert.equal(await reading.inputValue(), '');
    assert.equal(await currentAudio.count(), 0);
    assert.equal(await ai.isDisabled(), true);
    assert.equal(await generate().isDisabled(), true);
    await save();
    await page.evaluate(() => { window.studioNavigation.voiceQA.failSuggest = true; });
    await ai.click();
    const aiError = page.getByRole('alert').filter({ hasText: 'AI đang bận, hãy thử lại' });
    await aiError.waitFor();
    await aiError.getByRole('button', { name: 'Đóng thông báo' }).click();
    assert.equal(await reading.inputValue(), '');
    await page.evaluate(() => { window.studioNavigation.voiceQA.failSuggest = false; });
    await ai.click();
    await hints.getByRole('button', { name: 'Nhận', exact: true }).waitFor();
    await page.locator('textarea.stage-text').fill('Tai nghe khác giá 250.000đ');
    assert.equal(await hints.getByRole('button', { name: 'Nhận', exact: true }).isDisabled(), true, 'old hint must be rejected');
    await save(); await ai.click();
    await hints.getByRole('button', { name: 'Nhận', exact: true }).click();
    assert.equal(await reading.inputValue(), 'Tai nghe khác giá hai trăm năm mươi nghìn đồng.');
    assert.equal(await generate().isDisabled(), true, 'accepted AI reading must be saved before rendering');
    await save();
    const stored = await page.evaluate(() => window.studioNavigation.content.CH04.scenes[0]);
    assert.equal(stored.variants['interest:MUSIC'].spokenText, 'Đàn giá 250.000đ', 'base hint must not override private reading');
    await hints.getByRole('button', { name: 'Đóng', exact: true }).click();
    await page.evaluate(() => { window.studioNavigation.voiceQA.failRender = true; });
    await generate().click();
    const renderError = page.getByRole('alert').filter({ hasText: 'Máy sinh giọng chưa sẵn sàng' });
    await renderError.waitFor();
    await renderError.getByRole('button', { name: 'Đóng thông báo' }).click();
    await page.evaluate(() => { window.studioNavigation.voiceQA.failRender = false; });
    await generate().click();
    await currentAudio.waitFor({ timeout: 20000 });
    await currentAudio.evaluate(async audio => { await audio.play(); audio.pause(); });
    assert.equal(await currentAudio.evaluate(audio => audio.readyState > 0), true);
    assert.equal(await page.evaluate(() => window.studioNavigation.voiceQA.renders), 1);
    await generate().click();
    assert.equal(await page.evaluate(() => window.studioNavigation.voiceQA.renders), 1, 'ready lines must not be regenerated');

    await page.getByRole('button', { name: 'Cá nhân hóa', exact: true }).click();
    await page.getByLabel('Sở thích', { exact: true }).selectOption('SPORT');
    await page.locator('textarea.stage-text').fill('Giày thể thao mới giá 250.000đ');
    assert.equal(await reading.inputValue(), 'Giày thể thao mới giá 250.000đ');
    assert.equal(await currentAudio.count(), 0);
    await reading.fill('Giày thể thao mới giá hai trăm năm mươi nghìn đồng.');
    await save(); await generate().click();
    await currentAudio.waitFor({ timeout: 20000 });
    await currentAudio.evaluate(async audio => { await audio.play(); audio.pause(); });
    const sportAudio = await currentAudio.getAttribute('src');
    await page.getByLabel('Giới tính', { exact: true }).selectOption('FEMALE');
    await currentAudio.waitFor();
    assert.notEqual(await currentAudio.getAttribute('src'), sportAudio, 'female voice must not reuse male clip');
    await page.getByRole('button', { name: 'Chơi thử từ cảnh này', exact: true }).click();
    await page.locator('[aria-label="Giọng đọc của cảnh"]').waitFor({ state: 'attached' });
    assert.notEqual(await page.locator('[aria-label="Giọng đọc của cảnh"]').getAttribute('src'), sportAudio);
    await page.getByRole('button', { name: 'Quay lại trình soạn', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Tắt giọng câu này', exact: true }).check();
    assert.equal(await currentAudio.count(), 0);
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: dialogue invalidation, stale AI hints, apply/save/render, actual audio playback, personalization, gender and game preview`);
    await page.close();
  }
} finally { await browser.close(); }
