import { studioApi } from './studioClient.js';
import { patchSceneVoice, sceneReadText, uploadedVoiceKey } from './sceneVoice.js';
import { personalizedScenePatch } from './variantOps.js';

export function attachSceneRecording(scene, voice, answers) {
  return patchSceneVoice(scene, answers ? personalizedScenePatch(scene, answers, { voice }) : { voice });
}

export function validateRecordingFile(file) {
  if (!file?.size || !/\.mp3$/i.test(file.name) ||
    !['', 'audio/mpeg', 'audio/mp3', 'audio/x-mp3', 'audio/x-mpeg', 'application/octet-stream'].includes(file.type)) {
    throw new Error('Chọn tệp MP3 không rỗng. M4A cần đổi sang MP3 trước khi tải.');
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Bản thu MP3 tối đa 5 MB mỗi tệp.');
}

/** Validate the whole batch before uploading any file. Filenames match exact scene IDs. */
export function recordingUploadPlan(files, scenes, targetSceneId) {
  if (!files.length) throw new Error('Chọn ít nhất một bản thu MP3.');
  if (targetSceneId && files.length !== 1) throw new Error('Mỗi câu thoại chỉ chọn một bản thu.');
  const seen = new Set();
  return files.map(file => {
    validateRecordingFile(file);
    const sceneId = targetSceneId || file.name.replace(/\.mp3$/i, '');
    const scene = scenes.find(item => item.id === sceneId);
    if (!scene) throw new Error(`${file.name}: không có cảnh ${sceneId} trong bản nháp. Đặt tên tệp theo mã cảnh.`);
    if (!scene.speakerId || !sceneReadText(scene).trim()) throw new Error(`${file.name}: cảnh ${sceneId} phải có người nói và lời thoại.`);
    if (seen.has(sceneId)) throw new Error(`Có nhiều bản thu cho cảnh ${sceneId}. Chỉ chọn một tệp cho mỗi cảnh.`);
    seen.add(sceneId);
    return { file, sceneId };
  });
}

export async function uploadSceneRecording(code, sceneId, file, client = studioApi) {
  validateRecordingFile(file);
  if (!code || !sceneId) throw new Error('Bản thu cần có chương và cảnh.');
  const body = new FormData();
  body.append('file', file);
  const params = new URLSearchParams({ sceneId });
  const seconds = await recordingSeconds(file);
  if (seconds != null) params.set('seconds', String(seconds));
  const result = await client.upload(`/api/studio/chapters/${encodeURIComponent(code)}/voice/files?${params}`, body);
  const key = uploadedVoiceKey(result?.voice);
  if (!key || (result.key && result.key !== key)) throw new Error('Máy chủ chưa trả mã bản thu hợp lệ. Chưa gắn tệp vào cảnh.');
  return { ...result, key, sceneId };
}

async function recordingSeconds(file) {
  if (typeof Audio === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  const url = URL.createObjectURL(file);
  try {
    return await new Promise(resolve => {
      const audio = new Audio();
      const done = value => {
        audio.removeAttribute('src');
        audio.load();
        resolve(value);
      };
      audio.addEventListener('loadedmetadata', () => {
        const value = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : null;
        done(value);
      }, { once: true });
      audio.addEventListener('error', () => done(null), { once: true });
      audio.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
