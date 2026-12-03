import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import EditorPage from '/src/features/studio/EditorPage.jsx';
import { auth } from '/src/api/auth.api.js';
import '/src/index.css';

// All API requests are mocked; this fixture never changes deployed chapters.
const role = new URLSearchParams(location.search).get('role') || 'GAME_EDITOR';
const state = { uploads: [], saves: [], notices: [], failUpload: false, failSave: false, content: { id: 'CH01', title: 'Bản thu thử', sprites: {}, initialMoney: 500000, initialStats: { SAVING: 50, CUSTOM: 9 }, metadata: { targetAge: 14, goalDescription: 'Mục tiêu cũ', customRule: { keep: true } }, endingRules: { endings: [{ id: 'END_OK', title: 'Hoàn thành', fallback: true }], priorityOrder: ['END_OK'], customEnding: true }, endingReport: { weights: { choices: .65, miniGame: .35 }, customReport: 'keep' }, scenes: [
  { id: 'ch01_s03', type: 'dialogue', text: 'Câu thứ ba', speaker: 'An', speakerId: 'AN', characters: [], nextSceneId: 'ch01_s07' },
  { id: 'ch01_s07', type: 'dialogue', text: 'Câu thứ bảy', speaker: 'An', speakerId: 'AN', characters: [], nextSceneId: 'END' },
  { id: 'END', type: 'ending', title: 'Hết', characters: [] },
] } };
window.recordingFixture = state;
auth.getSnapshot = () => ({ actor: { id: 'qa', roles: [role] } });
auth.accountRequest = async (path, options = {}) => {
  if (path === '/api/studio/scene-schema') return {};
  if (path === '/api/studio/chapters/CH01/draft') {
    if (options.method === 'PUT') {
      if (state.failSave) throw Error('Không lưu được nháp');
      state.content = JSON.parse(JSON.stringify(options.body));
      state.saves.push(structuredClone(state.content));
      return { warnings: [] };
    }
    return { draft: { code: 'CH01', title: 'Bản thu thử', status: 'DRAFT', revision: 1 + state.saves.length }, content: structuredClone(state.content) };
  }
  if (path === '/api/studio/chapters/CH01/voice') return { pending: 0, items: state.content.scenes.filter(scene => scene.speakerId).map(scene => ({ sceneId: scene.id, speakerId: scene.speakerId, profile: scene.voice || 'adam', readText: scene.text, source: scene.voice?.startsWith('file:') ? 'UPLOAD' : 'GENERATED', status: 'READY', key: scene.voice?.replace('file:', '') || 'generated' })) };
  if (path.startsWith('/api/studio/chapters/CH01/voice/files?')) {
    const sceneId = new URL(path, location.origin).searchParams.get('sceneId');
    const file = options.body.get('file');
    state.uploads.push({ sceneId, filename: file.name, keys: [...options.body.keys()] });
    if (state.failUpload) throw Error('Không tải được bản thu');
    return { voice: `file:qa_${sceneId}`, key: `qa_${sceneId}`, url: `../v/qa_${sceneId}.mp3` };
  }
  throw Error(`Unexpected recording test request: ${path}`);
};
createRoot(document.getElementById('root')).render(<MemoryRouter><EditorPage code="CH01" notify={(...args) => state.notices.push(args)} /></MemoryRouter>);
const until = async (fn, label) => { for (let i = 0; i < 160; i++) { if (fn()) return; await new Promise(resolve => setTimeout(resolve, 50)); } throw Error(`Timeout: ${label}`); };
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
const check = (value, message) => { if (!value) throw Error(message); };
const chooseFiles = (label, files) => {
  const input = document.querySelector(`input[aria-label="${label}"]`);
  check(input && !input.disabled, `file input available: ${label}`);
  const transfer = new DataTransfer(); files.forEach(file => transfer.items.add(file));
  input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
};
const single = 'Chọn bản thu MP3 cho câu thoại';
const mp3 = name => new File(['ID3'], name, { type: 'audio/mpeg' });
async function run() {
  await until(() => document.querySelector('.scene-current-voice'), 'voice controls');
  if (role === 'GAME_REVIEWER' || role === 'GAME_MANAGER') {
    check(!button('Tải bản thu') && !button('Tải nhiều bản thu'), 'read-only roles must not upload');
    return { passed: true, role };
  }
  check(Boolean(button('Tải bản thu')), 'per-line upload');
  chooseFiles(single, [new File(['m4a'], 'recording.m4a', { type: 'audio/mp4' })]);
  await until(() => state.notices.some(([message]) => message.includes('M4A cần đổi sang MP3')), 'M4A rejected');
  check(state.uploads.length === 0, 'unsupported files never reach server');
  await until(() => !button('Tải bản thu').disabled, 'validation complete');
  state.failUpload = true;
  chooseFiles(single, [mp3('an_cau3.mp3')]);
  await until(() => state.notices.some(([message]) => message.includes('Không tải được bản thu')), 'server failure');
  await until(() => !button('Tải bản thu').disabled, 'retry enabled');
  check(state.saves.length === 0 && !state.content.scenes[0].voice && !button('Thay bản thu'), 'failed upload leaves draft unchanged');
  state.failUpload = false;
  chooseFiles(single, [mp3('an_cau3.mp3')]);
  await until(() => button('Thay bản thu') && !button('Lưu nháp').disabled, 'uploaded recording assigned');
  check(state.saves.length === 0 && !state.content.scenes[0].voice, 'upload must not silently save the draft');
  check(document.querySelector('.scene-current-voice audio').src.endsWith('/assets/v/qa_ch01_s03.mp3'), 'immediate preview uses uploaded file');
  check(button('Thay bản thu').disabled, 'save before uploading more');
  state.failSave = true;
  button('Lưu nháp').click();
  await until(() => state.notices.some(([message]) => message.includes('Không lưu được nháp')), 'save failure');
  await until(() => button('Lưu nháp') && !button('Lưu nháp').disabled, 'save retry');
  check(Boolean(button('Thay bản thu')), 'unsaved recording survives failed save');
  state.failSave = false;
  button('Lưu nháp').click();
  await until(() => state.saves.length === 1 && button('Thay bản thu') && !button('Thay bản thu').disabled, 'recording saved');
  check(state.saves[0].scenes[0].voice === 'file:qa_ch01_s03' && !state.saves[0].scenes[0].voiceUrl, 'persist file voice without stale URL');
  button('Dùng lại giọng máy').click();
  await until(() => button('Lưu nháp') && !button('Lưu nháp').disabled, 'removal can save');
  check(!document.querySelector('.scene-current-voice audio')?.src.includes('qa_ch01_s03'), 'removal never reuses uploaded clip');
  button('Lưu nháp').click();
  await until(() => state.saves.length === 2 && button('Tải bản thu') && !button('Tải bản thu').disabled, 'removal saved');
  check(!('voice' in state.saves[1].scenes[0]), 'removal deletes voice');
  check(state.uploads.every(upload => upload.keys.length === 1 && upload.keys[0] === 'file'), 'multipart contains original file');
  check(!button('Tải nhiều bản thu') && !document.querySelector('input[aria-label="Chọn nhiều bản thu theo mã cảnh"]'), 'bulk upload toolbar control is removed');
  const setInput = async (label, value) => {
    const input = document.querySelector(`[aria-label="${label}"]`);
    const prototype = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 80));
  };
  button('Thiết lập chương').click();
  await until(() => document.querySelector('.chapter-settings-dialog'), 'chapter settings');
  await setInput('Tên chương', 'Thay đổi sẽ hủy');
  const tab = name => [...document.querySelectorAll('[role=tab]')].find(el => el.querySelector('strong')?.textContent === name);
  tab('Nhân vật').click();
  await until(() => document.querySelector('.chapter-settings-panel h2')?.textContent === 'Nhân vật', 'characters tab');
  tab('Thông tin chung').click();
  await until(() => document.querySelector('[aria-label="Tên chương"]'), 'return to general');
  check(document.querySelector('[aria-label="Tên chương"]').value === 'Thay đổi sẽ hủy', 'switching sections keeps pending edits');
  button('Hủy').click();
  await until(() => !document.querySelector('.chapter-settings-dialog'), 'cancel settings');
  check(state.content.title === 'Bản thu thử', 'cancel leaves chapter unchanged');
  button('Thiết lập chương').click();
  await until(() => document.querySelector('[aria-label="Tên chương"]'), 'reopen settings');
  check(document.querySelector('[aria-label="Tên chương"]').value === 'Bản thu thử', 'cancel discards local changes');
  await setInput('Tên chương', 'Chương dễ hiểu hơn');
  await setInput('Số tiền ban đầu (đ)', '600000');
  await setInput('Mục tiêu chương', 'Mục tiêu mới');
  tab('Báo cáo kết quả').click();
  await until(() => document.querySelector('[aria-label="Lựa chọn (%)"]'), 'report weights');
  await setInput('Lựa chọn (%)', '70');
  await setInput('Mini-game (%)', '30');
  button('Áp dụng').click();
  await until(() => !document.querySelector('.chapter-settings-dialog'), 'apply settings');
  check(state.content.title === 'Bản thu thử', 'apply does not silently persist chapter');
  button('Lưu nháp').click();
  await until(() => state.saves.length === 3, 'save settings');
  check(state.content.title === 'Chương dễ hiểu hơn' && state.content.initialMoney === 600000, 'general fields saved');
  check(state.content.metadata.goalDescription === 'Mục tiêu mới' && state.content.metadata.customRule.keep, 'unknown metadata survives');
  check(state.content.initialStats.CUSTOM === 9 && state.content.endingRules.customEnding, 'advanced values survive');
  check(state.content.endingReport.weights.choices === .7 && state.content.endingReport.weights.miniGame === .3 && state.content.endingReport.customReport === 'keep', 'percentages map to existing fractional contract and preserve unknown report fields');
  button('Cá nhân hóa').click();
  await until(() => document.querySelector('select[aria-label="Giới tính"]') && button('Tải bản thu'), 'personalized upload controls');
  const selectGender = async value => {
    const select = document.querySelector('select[aria-label="Giới tính"]');
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 80));
  };
  await selectGender('FEMALE');
  check(document.querySelector('.scene-current-voice').textContent.includes('giới tính: nữ'), 'personalized upload scope is explained');
  chooseFiles(single, [mp3('female.mp3')]);
  await until(() => button('Thay bản thu') && button('Lưu nháp') && !button('Lưu nháp').disabled, 'personalized recording assigned');
  button('Lưu nháp').click();
  await until(() => state.saves.length === 4 && button('Thay bản thu') && !button('Thay bản thu').disabled, 'personalized recording saved');
  check(!state.content.scenes[0].voice && state.content.scenes[0].variants['gender:FEMALE'].voice === 'file:qa_ch01_s03', 'female recording never overwrites the base');
  check(!state.content.scenes[0].variants['gender:MALE'], 'male voice is unchanged');
  await selectGender('MALE');
  check(Boolean(button('Tải bản thu')) && !button('Thay bản thu'), 'other gender does not reuse female upload');
  check(!document.querySelector('.scene-current-voice audio')?.src.includes('qa_ch01_s03'), 'other gender plays its own voice');
  await selectGender('FEMALE');
  button('Dùng giọng bản gốc').click();
  await until(() => button('Lưu nháp') && !button('Lưu nháp').disabled, 'personalized removal');
  button('Lưu nháp').click();
  await until(() => state.saves.length === 5, 'personalized removal saved');
  check(!state.content.scenes[0].voice && !state.content.scenes[0].variants?.['gender:FEMALE']?.voice, 'removal restores inheritance and preserves base');
  return { passed: true, role, uploads: state.uploads, saves: state.saves.length };
}
run().then(result => { window.recordingUploadResult = result; }).catch(error => { window.recordingUploadResult = { passed: false, error: error.stack, notices: state.notices }; });
